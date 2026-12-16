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
const schemas = require("./events.schemas");
const { createLogger } = require("../../utils/logger");
const { maskEmail } = require("../../utils/string");
const { buildSearchFilters, getSearchRank, sortSearchResults } = require("./search.utils");
const crypto = require("crypto");

const logger = createLogger("events");

const DAY_MS = 24 * 60 * 60 * 1000;
const CREATOR_FIELDS = "first_name last_name avatar";

class EventsService {
    async create(userId, data) {
        const user = await this.#getUser(userId);
        const { calendar, member } = await this.#resolveCalendar(user, data.calendar_id);
        this.#requireEditor(member);

        const { start_at, end_at } = this.#resolveTimes(data.category, data);
        // Attendees, the location and the reminders in advance come with arrangements only.
        const attendees = await this.#buildAttendees(data.attendees ?? [], [user.email]);
        const reminders = this.#normalizeReminders(data.category, data.reminders);

        const event = await Event.create({
            calendar_id: calendar._id,
            creator_id: userId,
            title: data.title,
            description: data.description,
            category: data.category,
            start_at,
            end_at,
            color: data.color ?? null,
            location: data.location,
            is_all_day: data.is_all_day,
            reminders,
            ...buildReminderState(start_at, reminders),
            attendees,
        });
        logger.info({ userId, eventId: event.id, calendarId: calendar.id, category: event.category }, "event created");
        await event.populate("creator_id", CREATOR_FIELDS);

        void this.#notifyAttendees(event, user, attendees.map(item => item.email));

        return this.#toDto(event, { calendar, member });
    }

    async getById(userId, eventId) {
        const { event, calendar, member, attendee } = await this.#loadForRead(userId, eventId);
        return this.#toDto(event, { calendar, member, attendee });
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
        if (range && query.q) filter.$and.push({ $or: buildSearchFilters(query.q) });

        const events = range
            ? await Event.find(filter).sort({ start_at: 1 }).limit(LIST_LIMIT).populate("creator_id", CREATOR_FIELDS)
            : await this.#search(filter, query.q);

        const colors = await this.#loadCalendarColors(events, memberships);
        const getPerson = await this.#loadPeople(events);
        const items = [];
        for (const event of events) {
            const entry = memberships.get(String(event.calendar_id));
            const attendee = this.#findAttendee(event, user);
            // An event the user is only invited to disappears from his calendar after he declines it.
            if (!entry && attendee?.status === ATTENDEE_STATUSES.DECLINED) continue;

            items.push(await this.#toDto(event, {
                calendar: entry?.calendar ?? { color: colors.get(String(event.calendar_id)) },
                member: entry?.member,
                attendee,
                getPerson,
            }));
        }

        if (withHolidays) {
            items.push(...await this.#listHolidays(user.region, range, query.q));
        }

        return range
            ? items.sort((a, b) => a.start_at.localeCompare(b.start_at))
            : sortSearchResults(items, query.q);
    }

    // Goes from the best matches to the weaker ones, so the limit cuts off only the latter.
    async #search(filter, q) {
        const now = new Date();
        const periods = [
            { when: { end_at: { $gte: now } }, sort: { start_at: 1 } },
            { when: { end_at: { $lt: now } }, sort: { start_at: -1 } },
        ];
        const events = [];
        for (const match of buildSearchFilters(q)) {
            for (const { when, sort } of periods) {
                const left = SEARCH_LIMIT - events.length;
                if (left <= 0) return events;
                events.push(...await Event.find({ $and: [filter, match, when] })
                    .sort(sort).limit(left).populate("creator_id", CREATOR_FIELDS));
            }
        }
        return events;
    }

    async update(userId, eventId, body) {
        const { event, calendar, member, attendee } = await this.#loadForWrite(userId, eventId);
        const { category } = event;
        const updates = schemas.updateEvent[category].parse(body);

        const changes = {};
        for (const field of ["title", "description", "color", "location", "is_all_day", "is_completed"]) {
            if (updates[field] !== undefined) changes[field] = updates[field];
        }

        if (updates.start_at !== undefined || updates.end_at !== undefined) {
            const start_at = updates.start_at ?? event.start_at.toISOString();
            // Moving an arrangement keeps its duration, like in Google Calendar.
            const end_at = updates.end_at
                ?? new Date(Date.parse(start_at) + (event.end_at - event.start_at)).toISOString();
            Object.assign(changes, this.#resolveTimes(category, { start_at, end_at }));
        }

        // Reminders are recalculated when the time or the list of reminders changes.
        if (updates.reminders !== undefined || changes.start_at) {
            changes.reminders = this.#normalizeReminders(category, updates.reminders ?? event.reminders);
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

        return this.#toDto(event, { calendar: targetCalendar, member: targetMember, attendee });
    }

    async remove(userId, eventId) {
        const { event } = await this.#loadForWrite(userId, eventId);
        await event.deleteOne();
        logger.info({ userId, eventId }, "event deleted");
    }

    async addAttendees(userId, eventId, emails) {
        const { event, calendar, member, attendee } = await this.#loadForWrite(userId, eventId);
        const user = await this.#getUser(userId);

        if (event.category !== CATEGORIES.ARRANGEMENT) {
            throw createHttpError.BadRequest("Only arrangements can have attendees");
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

        return this.#toDto(event, { calendar, member, attendee });
    }

    async removeAttendee(userId, eventId, email) {
        const { event, calendar, member, attendee } = await this.#loadForWrite(userId, eventId);
        if (!event.attendees.some(item => item.email === email)) {
            throw createHttpError.NotFound("Attendee not found");
        }

        event.attendees = event.attendees.filter(item => item.email !== email);
        await event.save();
        logger.info({ userId, eventId, attendee: maskEmail(email) }, "attendee removed");

        // Editors can remove themselves too: then there is no invitation to answer any more.
        return this.#toDto(event, { calendar, member, attendee: attendee?.email === email ? null : attendee });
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

        return this.#toDto(event, { calendar, member, attendee });
    }

    // Used by the chat (REST and sockets): who may read an event may talk about it.
    async assertCanRead(userId, eventId) {
        const { event } = await this.#loadForRead(userId, eventId);
        return event;
    }

    // ---- sharing by link ----

    async enableSharing(userId, eventId) {
        const { event } = await this.#loadForWrite(userId, eventId);
        if (event.category !== CATEGORIES.ARRANGEMENT) {
            throw createHttpError.BadRequest("Only arrangements can be shared");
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

        return this.#toDto(event, { calendar, member, attendee });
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
     * Writing rules: viewer - nothing; editor and owner of the calendar - any event in it.
     */
    async #loadForWrite(userId, eventId) {
        const event = await this.#findEvent(eventId);
        const user = await this.#getUser(userId);
        const attendee = this.#findAttendee(event, user);
        let access;
        try {
            access = await calendarsService.getAccess(event.calendar_id, userId);
        } catch (err) {
            // A guest sees the event but is not a member of its calendar: 403 is more honest than "not found".
            if (err.status === 404 && attendee) {
                throw createHttpError.Forbidden("Invited people can only respond to the invitation");
            }
            throw err;
        }
        const { calendar, member } = access;

        this.#requireEditor(member);
        return { event, calendar, member, attendee };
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
     * Reminder: a moment (end = start). Task: the whole due day. Arrangement: 1 hour by default.
     */
    #resolveTimes(category, { start_at, end_at }) {
        const start = new Date(start_at);
        if (category === CATEGORIES.REMINDER) return { start_at: start, end_at: start };
        // "2026-12-24" is parsed as the UTC midnight.
        if (category === CATEGORIES.TASK) return { start_at: start, end_at: new Date(start.getTime() + DAY_MS - 1) };

        const end = end_at ? new Date(end_at) : new Date(start.getTime() + DEFAULT_ARRANGEMENT_DURATION_MS);
        if (end <= start) throw createHttpError.BadRequest("End must be after the start");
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

    // A reminder notifies at its own time, a task never does.
    #normalizeReminders(category, reminders = []) {
        if (category === CATEGORIES.REMINDER) return [0];
        return [...new Set(reminders)].sort((a, b) => a - b);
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

    // getPerson comes from the lists, which load the people of all their events at once.
    async #toDto(event, { calendar, member, attendee = null, getPerson }) {
        const canEdit = Boolean(member) && calendarsService.hasRole(member, ROLES.EDITOR);

        return toEventDto(event, {
            getPerson: getPerson ?? await this.#loadPeople([event]),
            color: event.color ?? calendar?.color ?? null,
            isReadonly: !canEdit,
            myStatus: attendee?.status ?? null,
            shareUrl: canEdit && event.share_token ? this.#shareInfo(event.share_token).url : null,
        });
    }

    // Names and avatars of the attendees. Someone invited before registering is found by the email.
    async #loadPeople(events) {
        const attendees = events.flatMap(event => event.attendees);
        if (!attendees.length) return () => null;

        const users = await UserModel.find({
            is_verified: true,
            $or: [
                { _id: { $in: attendees.map(item => item.user_id).filter(Boolean) } },
                { email: { $in: attendees.map(item => item.email) } },
            ],
        }).select("first_name last_name email avatar");
        const byId = new Map(users.map(user => [user.id, user]));
        const byEmail = new Map(users.map(user => [user.email, user]));
        return ({ user_id, email }) => byId.get(String(user_id)) ?? byEmail.get(email) ?? null;
    }

    async #loadCalendarColors(events, memberships) {
        const unknown = [...new Set(events.map(event => String(event.calendar_id)))].filter(id => !memberships.has(id));
        if (!unknown.length) return new Map();

        const calendars = await Calendar.find({ _id: { $in: unknown } }).select("color");
        return new Map(calendars.map(calendar => [calendar.id, calendar.color]));
    }

    async #listHolidays(region, range, q) {
        // A search finds the next date of every holiday: a year from today.
        const today = new Date(new Date().setUTCHours(0, 0, 0, 0));
        const from = range?.from ?? today;
        const to = range?.to ?? new Date(Date.UTC(today.getUTCFullYear() + 1, today.getUTCMonth(), today.getUTCDate()));

        const holidays = await holidaysService.getEventsInRange(region, from, to);
        return holidays
            .filter(event => !q || getSearchRank(event, q) >= 0)
            .map(event => toEventDto(event, { color: event.color, isReadonly: true }));
    }

    async #getUser(userId) {
        const user = await UserModel.findById(userId);
        if (!user) throw createHttpError.NotFound("User not found");
        return user;
    }
}

module.exports = new EventsService();
