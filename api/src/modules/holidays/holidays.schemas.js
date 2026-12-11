const { z } = require("zod");

const listHolidays = z.object({
    country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Country must be a 2-letter code").optional(),
    year: z.coerce.number().int().min(1970).max(2100).default(() => new Date().getUTCFullYear()),
});

module.exports = {
    listHolidays,
};
