const { z } = require("zod");
const { objectId, email } = require("../calendars/calendars.schemas");
const {
    CATEGORIES,
    ATTENDEE_STATUSES,
    MAX_ATTENDEES_PER_REQUEST,
    MAX_REMINDERS,
    MAX_REMINDER_MINUTES,
} = require("./event.constants");

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

// "2026-12-24" for the due date of a task, "2026-12-24T18:30:00+01:00" / "...Z" for everything that has a time.
const date = z.iso.date("Invalid date");
const dateTime = z.iso.datetime({ offset: true, message: "Invalid date and time" });
const dateInput = z.union([date, dateTime], "Invalid date");

const attendeeEmails = z.array(email).max(MAX_ATTENDEES_PER_REQUEST);

// Every category has the common fields and only the own ones after them.
const common = {
    title: z.string("Title is required").trim().min(1, "Title is required").max(100, "Title must be at most 100 characters"),
    description: z.string().trim().max(2000, "Description must be at most 2000 characters"),
    color: z.string().trim().regex(HEX_COLOR_REGEX, "Invalid event color").nullable(),
};

const fields = {
    // From a start to an end, in a place or online, with other people.
    [CATEGORIES.ARRANGEMENT]: {
        ...common,
        start_at: dateTime,
        end_at: dateTime,
        // A place or the link of an online arrangement; links to calls (Teams) are long.
        location: z.string().trim().max(1000, "Location must be at most 1000 characters"),
        reminders: z.array(z.int().min(0).max(MAX_REMINDER_MINUTES)).max(MAX_REMINDERS),
    },
    // A moment, or a whole day with the moment of the notification.
    [CATEGORIES.REMINDER]: { ...common, start_at: dateTime, is_all_day: z.boolean() },
    // A due date and whether it is done.
    [CATEGORIES.TASK]: { ...common, start_at: date },
};

const optional = {
    description: common.description.default(""),
    // Only here: a saved event stays in its calendar.
    calendar_id: objectId.optional(),
    color: common.color.optional(),
};

// Strict: a field of another category is an error, not something to ignore silently.
const createEvent = z.discriminatedUnion("category", [
    z.strictObject({
        ...fields[CATEGORIES.ARRANGEMENT],
        ...optional,
        category: z.literal(CATEGORIES.ARRANGEMENT),
        end_at: dateTime.optional(),
        location: fields[CATEGORIES.ARRANGEMENT].location.default(""),
        reminders: fields[CATEGORIES.ARRANGEMENT].reminders.default([]),
        attendees: attendeeEmails.default([]),
    }),
    z.strictObject({
        ...fields[CATEGORIES.REMINDER],
        ...optional,
        category: z.literal(CATEGORIES.REMINDER),
        is_all_day: fields[CATEGORIES.REMINDER].is_all_day.default(false),
    }),
    z.strictObject({ ...fields[CATEGORIES.TASK], ...optional, category: z.literal(CATEGORIES.TASK) }),
], "Unknown category");

const toUpdate = shape => z.strictObject(shape).partial()
    .refine(data => Object.keys(data).length > 0, "At least one field is required");

// By category of the saved event, which never changes. The service picks the schema after it has loaded the event.
const updateEvent = {
    [CATEGORIES.ARRANGEMENT]: toUpdate(fields[CATEGORIES.ARRANGEMENT]),
    [CATEGORIES.REMINDER]: toUpdate(fields[CATEGORIES.REMINDER]),
    [CATEGORIES.TASK]: toUpdate({ ...fields[CATEGORIES.TASK], is_completed: z.boolean() }),
};

const csv = schema => z.string().trim()
    .transform(value => value.split(",").map(item => item.trim()).filter(Boolean))
    .pipe(z.array(schema).max(50));

const listEvents = z.object({
    from: dateInput.optional(),
    to: dateInput.optional(),
    calendars: csv(z.union([objectId, z.literal("holidays")])).optional(),
    categories: csv(z.enum(Object.values(CATEGORIES), "Unknown category")).optional(),
    q: z.string().trim().min(1).max(100).optional(),
}).superRefine((data, ctx) => {
    if (Boolean(data.from) !== Boolean(data.to)) {
        ctx.addIssue({ code: "custom", path: [data.from ? "to" : "from"], message: "Both from and to are required" });
    }
    if (!data.from && !data.q) {
        ctx.addIssue({ code: "custom", path: ["from"], message: "Pass a range (from, to) or a search query (q)" });
    }
});

const eventParams = z.object({ id: objectId });
const attendeeParams = z.object({ id: objectId, email });

const sharedParams = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/, "Invalid link") });

const addAttendees = z.object({ emails: attendeeEmails.min(1, "At least one email is required") });

const rsvp = z.object({ status: z.enum([ATTENDEE_STATUSES.ACCEPTED, ATTENDEE_STATUSES.DECLINED, ATTENDEE_STATUSES.PENDING]) });

module.exports = {
    createEvent,
    updateEvent,
    listEvents,
    eventParams,
    attendeeParams,
    sharedParams,
    addAttendees,
    rsvp,
};
