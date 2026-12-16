const UserModel = require("../users/user.model");
const mailService = require("../mail/mail.service");
const pushService = require("./push.service");
const { formatOffset } = require("./reminder.utils");
const { ATTENDEE_STATUSES, CATEGORIES } = require("../events/event.constants");
const { createLogger } = require("../../utils/logger");

const logger = createLogger("notifications");

const clientUrl = (path = "") => `${process.env.CLIENT_BASE_URL || "http://localhost:5000"}${path}`;

class NotificationsService {
    /**
     * Reminder about an event: email (if the user did not turn it off) + push to all browsers of the user.
     * Recipients: the creator and the registered attendees who did not decline.
     */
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

    // Push for the registered people that were invited to an event / a calendar (the email is sent by the callers).
    notifyEventInvite(userIds, event, inviterName) {
        return pushService.sendToUsers(userIds, {
            title: `Invitation: ${event.title}`,
            body: `${inviterName} invited you`,
            event_id: event.id,
            url: clientUrl(`/calendar?event=${event.id}`),
        });
    }

    notifyCalendarShared(userId, calendar, inviterName) {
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
