const createHttpError = require("http-errors");
const { isValidObjectId } = require("mongoose");
const Event = require("./event.model");
const Calendar = require("../calendars/calendar.model");
const UserModel = require("../users/user.model");
const calendarsService = require("../calendars/calendars.service");
const holidaysService = require("../holidays/holidays.service");
const mailService = require("../mail/mail.service");
const notificationsService = require("../notifications/notifications.service");
const { buildReminderState } = require("../notifications/reminder.utils");
const toEventDto = require("../../dtos/event.dto");
const { ROLES, TYPES, HOLIDAYS_CALENDAR_ID } = require("../calendars/calendar.constants");
const {
    CATEGORIES,
    ATTENDEE_STATUSES,
    DEFAULT_ARRANGEMENT_DURATION_MS,
    MAX_RANGE_DAYS,
    MAX_ATTENDEES,
    LIST_LIMIT,
    SEARCH_LIMIT,
} = require("./event.constants");
const { createLogger } = require("../../utils/logger");
const { escapeRegExp, maskEmail } = require("../../utils/string");
const crypto = require("crypto");

const logger = createLogger("events");

const DAY_MS = 24 * 60 * 60 * 1000;
const CREATOR_FIELDS = "first_name last_name";

class EventsService {
    async create(userId, data) {
        const user = await this.#getUser(userId);
        const { calendar, member } = await this.#resolveCalendar(user, data.calendar_id);
        this.#requireEditor(member);

        if (data.category === CATEGORIES.REMINDER && data.attendees.length) {
            throw createHttpError.BadRequest("A reminder is personal and cannot have attendees");
        }

        const { start_at, end_at } = this.#resolveTimes(data);
        const attendees = await this.#buildAttendees(data.attendees, [user.email]);
        const reminders = this.#normalizeReminders(data.reminders, data.category);

        const event = await Event.create({
            calendar_id: calendar._id,
            creator_id: userId,
            title: data.title,
            description: data.description,
            category: data.category,
            start_at,
            end_at,
            is_all_day: data.is_all_day,
            color: data.color ?? null,
            location: data.location,
            reminders,
            ...buildReminderState(start_at, reminders),
            attendees,
        });
        logger.info({ userId, eventId: event.id, calendarId: calendar.id, category: event.category }, "event created");
        await event.populate("creator_id", CREATOR_FIELDS);

        void this.#notifyAttendees(event, user, attendees.map(item => item.email));

        return this.#toDto(event, { calendar, member, userId });
    }

    async getById(userId, eventId) {
        const { event, calendar, member, attendee } = await this.#loadForRead(userId, eventId);
        return this.#toDto(event, { calendar, member, attendee, userId });
    }

    /**
     * Events for the calendar view and for the search bar.
     * With from+to: events of the range + national holidays. With q: only matching ones.
     */
    async list(userId, query) {
        const user = await this.#getUser(userId);
        const calendars = await calendarsService.findAllOfUser(userId);
        const range = query.from ? this.#parseRange(query.from, query.to) : null;

        const memberships = new Map();
        for (const calendar of calendars) {
            memberships.set(calendar.id, { calendar, member: calendarsService.findMember(calendar, userId) });
        }

        // Which calendars are shown: the explicit list from the client, otherwise everything the user has not hidden.
        // A search without a range looks through everything, hidden calendars included.
        let ids;
        let withHolidays;
        if (query.calendars) {
            ids = query.calendars.filter(id => memberships.has(id));
            withHolidays = query.calendars.includes(HOLIDAYS_CALENDAR_ID);
        } else if (range) {
            ids = [...memberships.values()].filter(({ member }) => !member.is_hidden).map(({ calendar }) => calendar.id);
            withHolidays = !user.is_holidays_hidden;
        } else {
            ids = [...memberships.keys()];
            withHolidays = !user.is_holidays_hidden;
        }

        // Events the user is invited to are shown together with the main calendar, like in Google Calendar.
        const main = [...memberships.values()].find(({ calendar, member }) =>
            calendar.type === TYPES.MAIN && member.role === ROLES.OWNER);
        const showInvitations = Boolean(main) && ids.includes(main.calendar.id);

        const filter = { $and: [{
            $or: [
                { calendar_id: { $in: ids } },
                ...(showInvitations ? [{ $or: [{ "attendees.user_id": user._id }, { "attendees.email": user.email }] }] : []),
            ],
        }] };
        if (range) filter.$and.push({ start_at: { $lt: range.to }, end_at: { $gte: range.from } });
        if (query.categories) filter.$and.push({ category: { $in: query.categories } });
        if (query.q) {
            const regex = new RegExp(escapeRegExp(query.q), "i");
            filter.$and.push({ $or: [{ title: regex }, { description: regex }, { location: regex }] });
        }

        const events = await Event.find(filter)
            .sort({ start_at: 1 })
            .limit(range ? LIST_LIMIT : SEARCH_LIMIT)
            .populate("creator_id", CREATOR_FIELDS);

        const colors = await this.#loadCalendarColors(events, memberships);
        const items = [];
        for (const event of events) {
            const entry = memberships.get(String(event.calendar_id));
            const attendee = this.#findAttendee(event, user);
            // An event the user is only invited to disappears from his calendar after he declines it.
            if (!entry && attendee?.status === ATTENDEE_STATUSES.DECLINED) continue;

            items.push(this.#toDto(event, {
                calendar: entry?.calendar ?? { color: colors.get(String(event.calendar_id)) },
                member: entry?.member,
                attendee: entry?.member ? null : attendee,
                userId,
            }));
        }

        if (withHolidays) {
            items.push(...await this.#listHolidays(user.region, range, query.q));
        }

        return items.sort((a, b) => a.start_at.localeCompare(b.start_at));
    }

    async update(userId, eventId, updates) {
        const { event, calendar, member } = await this.#loadForWrite(userId, eventId);
        const category = updates.category ?? event.category;
        const isAllDay = updates.is_all_day ?? event.is_all_day;

        if (updates.is_completed !== undefined && category !== CATEGORIES.TASK) {
            throw createHttpError.BadRequest("Only tasks can be completed");
        }
        if (category === CATEGORIES.REMINDER && event.attendees.length) {
            throw createHttpError.BadRequest("A reminder is personal and cannot have attendees");
        }

        const changes = {};
        for (const field of ["title", "description", "category", "is_all_day", "color", "location", "is_completed"]) {
            if (updates[field] !== undefined) changes[field] = updates[field];
        }

        if (["start_at", "end_at", "is_all_day", "category"].some(field => updates[field] !== undefined)) {
            const times = this.#resolveTimes({
                category,
                is_all_day: isAllDay,
                start_at: updates.start_at ?? event.start_at.toISOString(),
                end_at: updates.end_at,
            });
            // Moving an event keeps its duration, like in Google Calendar.
            if (updates.end_at === undefined && updates.start_at !== undefined
                && category !== CATEGORIES.REMINDER && isAllDay === event.is_all_day) {
                times.end_at = new Date(times.start_at.getTime() + (event.end_at - event.start_at));
            }
            Object.assign(changes, times);
        }

        // Reminders are recalculated when the time, the category or the list of reminders changes.
        if (updates.reminders !== undefined || changes.start_at || updates.category !== undefined) {
            changes.reminders = this.#normalizeReminders(updates.reminders ?? event.reminders, category);
            Object.assign(changes, buildReminderState(changes.start_at ?? event.start_at, changes.reminders));
        }

        let targetCalendar = calendar;
        let targetMember = member;
        if (updates.calendar_id && updates.calendar_id !== String(event.calendar_id)) {
            ({ calendar: targetCalendar, member: targetMember } =
                await calendarsService.getAccess(updates.calendar_id, userId));
            this.#requireEditor(targetMember);
            changes.calendar_id = targetCalendar._id;
        }

        event.set(changes);
        await event.save();
        logger.info({ userId, eventId, fields: Object.keys(changes) }, "event updated");

        return this.#toDto(event, { calendar: targetCalendar, member: targetMember, userId });
    }

    async remove(userId, eventId) {
        const { event } = await this.#loadForWrite(userId, eventId);
        await event.deleteOne();
        logger.info({ userId, eventId }, "event deleted");
    }

    async addAttendees(userId, eventId, emails) {
        const { event, calendar, member } = await this.#loadForWrite(userId, eventId);
        const user = await this.#getUser(userId);

        if (event.category === CATEGORIES.REMINDER) {
            throw createHttpError.BadRequest("A reminder is personal and cannot have attendees");
        }
        const known = event.attendees.map(item => item.email);
        const added = await this.#buildAttendees(emails, [user.email, ...known]);
        if (!added.length) {
            throw createHttpError.Conflict("These people are already invited");
        }
        if (event.attendees.length + added.length > MAX_ATTENDEES) {
            throw createHttpError.Conflict(`An event can have at most ${MAX_ATTENDEES} attendees`);
        }

        event.attendees.push(...added);
        await event.save();
        logger.info({ userId, eventId, count: added.length }, "attendees invited");

        void this.#notifyAttendees(event, user, added.map(item => item.email));

        return this.#toDto(event, { calendar, member, userId });
    }

    async removeAttendee(userId, eventId, email) {
        const { event, calendar, member } = await this.#loadForWrite(userId, eventId);
        if (!event.attendees.some(item => item.email === email)) {
            throw createHttpError.NotFound("Attendee not found");
        }

        event.attendees = event.attendees.filter(item => item.email !== email);
        await event.save();
        logger.info({ userId, eventId, attendee: maskEmail(email) }, "attendee removed");

        return this.#toDto(event, { calendar, member, userId });
    }

    // Answer of the invited person: accepted / declined.
    async respond(userId, eventId, status) {
        const { event, calendar, member, attendee } = await this.#loadForRead(userId, eventId);
        if (!attendee) {
            throw createHttpError.Forbidden("You are not invited to this event");
        }

        attendee.status = status;
        attendee.user_id = userId;
        await event.save();
        logger.info({ userId, eventId, status }, "invitation answered");

        return this.#toDto(event, { calendar, member, attendee, userId });
    }

    // Used by the chat (REST and sockets): who may read an event may talk about it.
    async assertCanRead(userId, eventId) {
        const { event } = await this.#loadForRead(userId, eventId);
        return event;
    }

    // ---- sharing by link ----

    async enableSharing(userId, eventId) {
        const { event } = await this.#loadForWrite(userId, eventId);
        if (event.category === CATEGORIES.REMINDER) {
            throw createHttpError.BadRequest("A reminder is personal and cannot be shared");
        }

        if (!event.share_token) {
            event.share_token = crypto.randomBytes(24).toString("base64url");
            await event.save();
            logger.info({ userId, eventId }, "event sharing enabled");
        }
        return this.#shareInfo(event.share_token);
    }

    async disableSharing(userId, eventId) {
        const { event } = await this.#loadForWrite(userId, eventId);
        event.share_token = undefined;
        await event.save();
        logger.info({ userId, eventId }, "event sharing disabled");
    }

    // Public read-only preview: no attendees, no chat, no emails.
    async getShared(token) {
        const event = await this.#findShared(token);
        const calendar = await Calendar.findById(event.calendar_id).select("color");

        return {
            title: event.title,
            description: event.description,
            category: event.category,
            start_at: event.start_at.toISOString(),
            end_at: event.end_at.toISOString(),
            is_all_day: event.is_all_day,
            location: event.location,
            color: event.color ?? calendar?.color ?? null,
            organizer: event.creator_id?.first_name ? `${event.creator_id.first_name} ${event.creator_id.last_name}` : null,
            attendees_count: event.attendees.length,
        };
    }

    // The person who opened the link becomes an attendee: the event appears in his calendar and he can use the chat.
    async joinShared(userId, token) {
        const event = await this.#findShared(token);
        const user = await this.#getUser(userId);
        const calendar = await Calendar.findById(event.calendar_id);
        const member = calendar && calendarsService.findMember(calendar, userId);
        let attendee = this.#findAttendee(event, user);

        if (!member && !attendee) {
            if (event.attendees.length >= MAX_ATTENDEES) {
                throw createHttpError.Conflict(`An event can have at most ${MAX_ATTENDEES} attendees`);
            }
            event.attendees.push({ email: user.email, user_id: user._id, status: ATTENDEE_STATUSES.ACCEPTED });
            await event.save();
            attendee = this.#findAttendee(event, user);
            logger.info({ userId, eventId: event.id }, "joined an event by link");
        }

        return this.#toDto(event, { calendar, member, attendee, userId });
    }

    async #findShared(token) {
        const event = await Event.findOne({ share_token: token }).populate("creator_id", CREATOR_FIELDS);
        if (!event) throw createHttpError.NotFound("Shared event not found");
        return event;
    }

    #shareInfo(token) {
        return { share_token: token, url: `${process.env.CLIENT_BASE_URL || "http://localhost:5000"}/shared/${token}` };
    }

    // ---- access ----

    // Reading is allowed for calendar members and for invited people.
    async #loadForRead(userId, eventId) {
        const event = await this.#findEvent(eventId);
        const user = await this.#getUser(userId);
        const calendar = await Calendar.findById(event.calendar_id);
        const member = calendar && calendarsService.findMember(calendar, userId);
        const attendee = this.#findAttendee(event, user);

        if (!member && !attendee) throw createHttpError.NotFound("Event not found");
        return { event, calendar, member, attendee };
    }

    /**
     * Writing rules: viewer - nothing; editor - only own events; owner of the calendar - any event.
     */
    async #loadForWrite(userId, eventId) {
        const event = await this.#findEvent(eventId);
        let access;
        try {
            access = await calendarsService.getAccess(event.calendar_id, userId);
        } catch (err) {
            // A guest sees the event but is not a member of its calendar: 403 is more honest than "not found".
            const user = await this.#getUser(userId);
            if (err.status === 404 && this.#findAttendee(event, user)) {
                throw createHttpError.Forbidden("Invited people can only respond to the invitation");
            }
            throw err;
        }
        const { calendar, member } = access;

        this.#requireEditor(member);
        if (!calendarsService.hasRole(member, ROLES.OWNER) && String(event.creator_id?._id ?? event.creator_id) !== String(userId)) {
            throw createHttpError.Forbidden("You can change only your own events in this calendar");
        }
        return { event, calendar, member };
    }

    async #findEvent(eventId) {
        if (!isValidObjectId(eventId)) throw createHttpError.NotFound("Event not found");
        const event = await Event.findById(eventId).populate("creator_id", CREATOR_FIELDS);
        if (!event) throw createHttpError.NotFound("Event not found");
        return event;
    }

    #requireEditor(member) {
        if (!calendarsService.hasRole(member, ROLES.EDITOR)) {
            throw createHttpError.Forbidden("This calendar is read-only for you");
        }
    }

    async #resolveCalendar(user, calendarId) {
        // No calendar in the request (quick create) - the main one.
        if (!calendarId) {
            const calendar = await calendarsService.createMainCalendar(user._id, `${user.first_name} ${user.last_name}`);
            return { calendar, member: calendarsService.findMember(calendar, user._id) };
        }
        return calendarsService.getAccess(calendarId, user._id);
    }

    // ---- time ----

    /**
     * Turns the input of the client into start_at / end_at (UTC).
     * Reminder: a moment (end = start). Task: end is optional. Arrangement: 1 hour by default.
     * All-day: only the dates matter, both days are included.
     */
    #resolveTimes({ category, is_all_day, start_at, end_at }) {
        if (is_all_day) {
            const startDay = new Date(`${start_at.slice(0, 10)}T00:00:00.000Z`);
            const lastDay = category === CATEGORIES.REMINDER || !end_at ? start_at.slice(0, 10) : end_at.slice(0, 10);
            const end = new Date(new Date(`${lastDay}T00:00:00.000Z`).getTime() + DAY_MS - 1);
            if (end < startDay) throw createHttpError.BadRequest("End date must not be before the start date");
            return { start_at: startDay, end_at: end };
        }

        const start = new Date(start_at);
        if (category === CATEGORIES.REMINDER) return { start_at: start, end_at: start };

        if (!end_at) {
            const end = category === CATEGORIES.ARRANGEMENT ? new Date(start.getTime() + DEFAULT_ARRANGEMENT_DURATION_MS) : start;
            return { start_at: start, end_at: end };
        }

        const end = new Date(end_at);
        if (end < start || (category === CATEGORIES.ARRANGEMENT && end.getTime() === start.getTime())) {
            throw createHttpError.BadRequest("End must be after the start");
        }
        return { start_at: start, end_at: end };
    }

    // "2026-12-01" for "to" means the whole day, so the end is exclusive: the next midnight.
    #parseRange(from, to) {
        const start = from.includes("T") ? new Date(from) : new Date(`${from}T00:00:00.000Z`);
        const end = to.includes("T") ? new Date(to) : new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS);

        if (end <= start) throw createHttpError.BadRequest("\"to\" must be after \"from\"");
        if (end - start > MAX_RANGE_DAYS * DAY_MS) {
            throw createHttpError.BadRequest(`The range must not exceed ${MAX_RANGE_DAYS} days`);
        }
        return { from: start, to: end };
    }

    // A "reminder" event without any offset would never notify anybody, so it notifies at its start time.
    #normalizeReminders(reminders, category) {
        const unique = [...new Set(reminders)].sort((a, b) => a - b);
        return category === CATEGORIES.REMINDER && !unique.length ? [0] : unique;
    }

    // ---- attendees ----

    async #buildAttendees(emails, excluded) {
        const unique = [...new Set(emails)].filter(email => !excluded.includes(email));
        if (!unique.length) return [];

        const users = await UserModel.find({ email: { $in: unique }, is_verified: true }).select("email");
        const byEmail = new Map(users.map(user => [user.email, user._id]));

        return unique.map(email => ({ email, user_id: byEmail.get(email) ?? null, status: ATTENDEE_STATUSES.PENDING }));
    }

    #findAttendee(event, user) {
        return event.attendees.find(item => item.email === user.email || String(item.user_id) === String(user._id)) ?? null;
    }

    // Runs after the response was sent: a slow or broken SMTP server must not slow down or break the request.
    async #notifyAttendees(event, organizer, emails) {
        const inviterName = `${organizer.first_name} ${organizer.last_name}`;
        const results = await Promise.allSettled(emails.map(email => mailService.sendEventInvite(email, {
            eventTitle: event.title,
            startAt: event.start_at,
            inviterName,
            eventId: event.id,
        })));

        results.forEach((result, index) => {
            if (result.status === "rejected") {
                logger.error({ err: result.reason, eventId: event.id, invitee: maskEmail(emails[index]) }, "failed to send event invitation");
            }
        });

        const userIds = event.attendees.filter(item => emails.includes(item.email) && item.user_id).map(item => item.user_id);
        await notificationsService.notifyEventInvite(userIds, event, inviterName);
    }

    // ---- output ----

    #toDto(event, { calendar, member, attendee = null, userId }) {
        const isOwner = member && calendarsService.hasRole(member, ROLES.OWNER);
        const isCreator = String(event.creator_id?._id ?? event.creator_id) === String(userId);
        const canEdit = Boolean(member) && (isOwner || (calendarsService.hasRole(member, ROLES.EDITOR) && isCreator));

        return toEventDto(event, {
            color: event.color ?? calendar?.color ?? null,
            isReadonly: !canEdit,
            myStatus: attendee?.status ?? null,
            shareUrl: canEdit && event.share_token ? this.#shareInfo(event.share_token).url : null,
        });
    }

    async #loadCalendarColors(events, memberships) {
        const unknown = [...new Set(events.map(event => String(event.calendar_id)))].filter(id => !memberships.has(id));
        if (!unknown.length) return new Map();

        const calendars = await Calendar.find({ _id: { $in: unknown } }).select("color");
        return new Map(calendars.map(calendar => [calendar.id, calendar.color]));
    }

    async #listHolidays(region, range, q) {
        const year = new Date().getUTCFullYear();
        const from = range?.from ?? new Date(Date.UTC(year, 0, 1));
        const to = range?.to ?? new Date(Date.UTC(year + 1, 0, 1));

        const holidays = await holidaysService.getEventsInRange(region, from, to);
        const needle = q?.toLowerCase();
        return holidays
            .filter(event => !needle || `${event.title} ${event.description}`.toLowerCase().includes(needle))
            .map(event => toEventDto(event, { color: event.color, isReadonly: true }));
    }

    async #getUser(userId) {
        const user = await UserModel.findById(userId);
        if (!user) throw createHttpError.NotFound("User not found");
        return user;
    }
}

module.exports = new EventsService();
