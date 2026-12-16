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

// "2026-12-24" (for all-day events) or "2026-12-24T18:30:00+01:00" / "...Z" (for the rest).
const date = z.iso.date("Invalid date");
const dateTime = z.iso.datetime({ offset: true, message: "Invalid date and time" });
const dateInput = z.union([date, dateTime], "Invalid date");

const fields = {
    title: z.string("Title is required").trim().min(1, "Title is required").max(100, "Title must be at most 100 characters"),
    description: z.string().trim().max(2000, "Description must be at most 2000 characters"),
    category: z.enum(Object.values(CATEGORIES), "Unknown category"),
    calendar_id: objectId,
    is_all_day: z.boolean(),
    start_at: dateInput,
    end_at: dateInput,
    color: z.string().trim().regex(HEX_COLOR_REGEX, "Invalid event color").nullable(),
    // A place or the link of an online arrangement; links to calls (Teams) are long.
    location: z.string().trim().max(1000, "Location must be at most 1000 characters"),
    reminders: z.array(z.int().min(0).max(MAX_REMINDER_MINUTES)).max(MAX_REMINDERS),
};

const attendeeEmails = z.array(email).max(MAX_ATTENDEES_PER_REQUEST);

// Timed events need a time, all-day events may come with a plain date.
const checkTimeFormat = (data, ctx) => {
    if (data.is_all_day) return;
    for (const field of ["start_at", "end_at"]) {
        if (data[field] !== undefined && !data[field].includes("T")) {
            ctx.addIssue({ code: "custom", path: [field], message: "Time is required for events that are not all-day" });
        }
    }
};

const createEvent = z.object({
    title: fields.title,
    description: fields.description.default(""),
    category: fields.category.default(CATEGORIES.ARRANGEMENT),
    calendar_id: fields.calendar_id.optional(),
    is_all_day: fields.is_all_day.default(false),
    start_at: fields.start_at,
    end_at: fields.end_at.optional(),
    color: fields.color.optional(),
    location: fields.location.default(""),
    reminders: fields.reminders.default([]),
    attendees: attendeeEmails.default([]),
}).superRefine(checkTimeFormat);

const updateEvent = z.object({
    title: fields.title,
    description: fields.description,
    category: fields.category,
    calendar_id: fields.calendar_id,
    is_all_day: fields.is_all_day,
    start_at: fields.start_at,
    end_at: fields.end_at,
    color: fields.color,
    location: fields.location,
    reminders: fields.reminders,
    is_completed: z.boolean(),
}).partial()
    .refine(data => Object.keys(data).length > 0, "At least one field is required")
    .superRefine((data, ctx) => {
        // Without is_all_day in the request the stored value decides, it is checked in the service.
        if (data.is_all_day === false) checkTimeFormat(data, ctx);
    });

const csv = schema => z.string().trim()
    .transform(value => value.split(",").map(item => item.trim()).filter(Boolean))
    .pipe(z.array(schema).max(50));

const listEvents = z.object({
    from: dateInput.optional(),
    to: dateInput.optional(),
    calendars: csv(z.union([objectId, z.literal("holidays")])).optional(),
    categories: csv(fields.category).optional(),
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
