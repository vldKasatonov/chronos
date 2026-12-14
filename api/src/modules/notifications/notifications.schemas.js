const { z } = require("zod");

const subscribe = z.object({
    endpoint: z.url("Invalid endpoint").max(2048),
    keys: z.object({
        p256dh: z.string().min(1).max(512),
        auth: z.string().min(1).max(512),
    }),
});

const unsubscribe = z.object({ endpoint: z.url("Invalid endpoint").max(2048) });

module.exports = { subscribe, unsubscribe };
