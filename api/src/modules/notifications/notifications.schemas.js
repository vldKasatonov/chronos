const { z } = require("zod");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

const markRead = z.object({ ids: z.array(objectId).min(1).max(50) });

const subscribe = z.object({
    endpoint: z.url("Invalid endpoint").max(2048),
    keys: z.object({
        p256dh: z.string().min(1).max(512),
        auth: z.string().min(1).max(512),
    }),
});

const unsubscribe = z.object({ endpoint: z.url("Invalid endpoint").max(2048) });

module.exports = { markRead, subscribe, unsubscribe };
