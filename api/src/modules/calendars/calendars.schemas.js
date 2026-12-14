const { z } = require("zod");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");
const email = z.string().trim().toLowerCase().pipe(z.email("Invalid email"));
const color = z
    .string("Calendar color is required")
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Invalid calendar color");

const name = z
    .string("Calendar name is required")
    .trim()
    .nonempty("Calendar name is required")
    .max(32, "Calendar name must be at most 32 characters");
const description = z
    .string("Calendar description is required")
    .trim()
    .max(128, "Calendar description must be at most 128 characters");

const createCalendar = z.object({
    name,
    description: description.default(""),
    color,
});

const updateCalendar = z.object({
    name,
    description,
    color,
}).partial().refine(data => Object.keys(data).length > 0, "At least one field is required");

// :id is an ObjectId or the virtual "holidays" calendar.
const calendarIdParams = z.object({ id: z.union([objectId, z.literal("holidays")]) });
const realCalendarParams = z.object({ id: objectId });
const memberParams = z.object({ id: objectId, userId: objectId });
const inviteParams = z.object({ id: objectId, email });

const setVisibility = z.object({ is_hidden: z.boolean("is_hidden is required") });

const addMember = z.object({
    email,
    role: z.enum(["editor", "viewer"]).default("viewer"),
});

const updateMember = z.object({ role: z.enum(["editor", "viewer"]) });

module.exports = {
    createCalendar,
    updateCalendar,
    calendarIdParams,
    realCalendarParams,
    memberParams,
    inviteParams,
    setVisibility,
    addMember,
    updateMember,
    objectId,
    email,
};
