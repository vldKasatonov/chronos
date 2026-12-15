const { z } = require("zod");
const { name, username, region } = require("../auth/auth.schemas");

const updateMe = z.object({
    first_name: name,
    last_name: name,
    username,
    region,
    email_notifications: z.boolean(),
}).partial().refine(data => Object.keys(data).length > 0, "At least one field is required");

module.exports = {
    updateMe,
};
