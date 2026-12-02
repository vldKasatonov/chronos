const { z } = require("zod");

const createCalendar = z.object({
    name: z
        .string("Calendar name is required")
        .trim()
        .nonempty("Calendar name is required")
        .max(32, "Calendar name must be at most 32 characters"),
    description: z
        .string("Calendar description is required")
        .trim()
        .max(128, "Calendar name must be at most 128 characters"),
    color: z
        .string("Calendar color is required")
        .trim()
        .regex(/^#[0-9a-fA-F]{6}$/, "Invalid calendar color"),
});

module.exports = {
    createCalendar,
};