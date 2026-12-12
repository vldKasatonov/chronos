const { z } = require("zod");
const { objectId } = require("../calendars/calendars.schemas");

const sendMessage = z.object({
    text: z.string("Message text is required").trim().min(1, "Message text is required").max(1000, "Message must be at most 1000 characters"),
});

// "before" is the id of the oldest message the client already has: the next page is older than it.
const listMessages = z.object({
    before: objectId.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
});

module.exports = { sendMessage, listMessages };
