const UserModel = require("../users/user.model");
const mailService = require("../mail/mail.service");
const pushService = require("./push.service");
const Notification = require("./notification.model");
const { NOTIFICATION_TYPES } = require("./notification.constants");
const { toNotificationDto } = require("../../dtos/notification.dto");
const { formatOffset } = require("./reminder.utils");
const { ATTENDEE_STATUSES, CATEGORIES } = require("../events/event.constants");
const { createLogger } = require("../../utils/logger");

const logger = createLogger("notifications");

const clientUrl = (path = "") => `${process.env.CLIENT_BASE_URL || "http://localhost:5000"}${path}`;

const MAX_NOTIFICATIONS = 50;

class NotificationsService {
    async list(userId) {
        const notifications = await Notification.find({ user_id: userId })
            .sort({ created_at: -1 })
            .limit(MAX_NOTIFICATIONS)
            .populate("sender_id", "first_name last_name avatar")
            .populate("event_id", "title category start_at end_at is_all_day");
        return notifications
            .filter(item => item.type === NOTIFICATION_TYPES.CALENDAR_SHARED || item.event_id)
            .map(toNotificationDto);
    }

    async markRead(userId, ids) {
        await Notification.updateMany({ _id: { $in: ids }, user_id: userId, is_read: false }, { is_read: true });
    }

    async removeByCalendar(calendarId, userId) {
        try {
            await Notification.deleteMany({ calendar_id: calendarId, ...(userId && { user_id: userId }) });
        } catch (err) {
            logger.error({ err, calendarId, userId }, "failed to remove calendar notifications");
        }
    }

    async removeByEvent(eventId, userId) {
        try {
            await Notification.deleteMany({ event_id: eventId, ...(userId && { user_id: userId }) });
        } catch (err) {
            logger.error({ err, eventId, userId }, "failed to remove event notifications");
        }
    }

    async notifyEventCreated(event, calendar, creatorId) {
        const skipped = new Set([creatorId, ...event.attendees.map(item => item.user_id)].filter(Boolean).map(String));
        const recipients = calendar.members.filter(item => !skipped.has(String(item.user_id)));
        if (!recipients.length) return;

        try {
            await Notification.insertMany(recipients.map(item => ({
                user_id: item.user_id,
                type: NOTIFICATION_TYPES.EVENT_CREATED,
                sender_id: creatorId,
                calendar_id: calendar._id,
                calendar_name: calendar.name,
                event_id: event._id,
            })));
        } catch (err) {
            logger.error({ err, eventId: event.id, calendarId: calendar.id }, "failed to save event notifications");
        }
    }

    async notifyEventMoved(event, calendar, editorId, previousTime) {
        const memberIds = new Set(calendar?.members.map(item => String(item.user_id)));
        const attendeeIds = event.attendees
            .filter(item => item.user_id && item.status !== ATTENDEE_STATUSES.DECLINED)
            .map(item => String(item.user_id));
        const recipientIds = [...new Set([...memberIds, ...attendeeIds])].filter(id => id !== String(editorId));
        if (!recipientIds.length) return;

        try {
            await Notification.deleteMany({ event_id: event._id, type: NOTIFICATION_TYPES.EVENT_MOVED });
            await Notification.insertMany(recipientIds.map(id => ({
                user_id: id,
                type: NOTIFICATION_TYPES.EVENT_MOVED,
                sender_id: editorId,
                calendar_id: event.calendar_id,
                calendar_name: memberIds.has(id) ? calendar.name : null,
                event_id: event._id,
                previous_time: previousTime,
            })));
        } catch (err) {
            logger.error({ err, eventId: event.id }, "failed to save notifications about the moved event");
        }
    }

    async sendReminders(event, offsets) {
        const recipients = await this.#findRecipients(event);
        if (!recipients.length) return;

        for (const offset of offsets) {
            const when = formatOffset(offset);

            await Promise.all(recipients.filter(user => user.email_notifications).map(async user => {
                try {
                    await mailService.sendEventReminder(user.email, {
                        eventTitle: event.title,
                        startAt: event.start_at,
                        timeZone: user.time_zone,
                        when,
                        eventId: event.id,
                        isReminder: event.category === CATEGORIES.REMINDER,
                        isAllDay: event.is_all_day,
                    });
                } catch (err) {
                    logger.error({ err, eventId: event.id, userId: user.id }, "failed to send reminder email");
                }
            }));

            await pushService.sendToUsers(recipients.map(user => user._id), {
                title: event.title,
                body: event.is_all_day ? "Today" : offset === 0 ? "Starts now" : `Starts ${when}`,
                event_id: event.id,
                url: clientUrl(`/calendar?event=${event.id}`),
            });
        }
        logger.info({ eventId: event.id, offsets, recipients: recipients.length }, "reminders sent");
    }

    notifyEventInvite(userIds, event, inviterName) {
        return pushService.sendToUsers(userIds, {
            title: `Invitation: ${event.title}`,
            body: `${inviterName} invited you`,
            event_id: event.id,
            url: clientUrl(`/calendar?event=${event.id}`),
        });
    }

    async notifyCalendarShared(userId, calendar, { inviterId, inviterName, role }) {
        try {
            await Notification.create({
                user_id: userId,
                type: NOTIFICATION_TYPES.CALENDAR_SHARED,
                sender_id: inviterId,
                calendar_id: calendar._id,
                calendar_name: calendar.name,
                role,
            });
        } catch (err) {
            logger.error({ err, userId, calendarId: calendar.id }, "failed to save calendar notification");
        }

        return pushService.sendToUsers([userId], {
            title: `Calendar shared: ${calendar.name}`,
            body: `${inviterName} shared a calendar with you`,
            url: clientUrl("/calendar"),
        });
    }

    async #findRecipients(event) {
        const attendeeEmails = event.attendees
            .filter(attendee => attendee.status !== ATTENDEE_STATUSES.DECLINED)
            .map(attendee => attendee.email);

        return UserModel.find({
            $or: [
                { _id: event.creator_id },
                { email: { $in: attendeeEmails }, is_verified: true },
            ],
        });
    }
}

module.exports = new NotificationsService();
