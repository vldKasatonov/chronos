const { z } = require("zod");
const { name, username, region } = require("../auth/auth.schemas");
const { AVATARS } = require("./avatars");
const { isTimeZone } = require("../../utils/timeZone");

const updateMe = z.object({
    first_name: name,
    last_name: name,
    username,
    region,
    avatar: z.enum(AVATARS),
    email_notifications: z.boolean(),
    time_zone: z.string().min(1).max(64).refine(isTimeZone, "Unknown time zone"),
}).partial().refine(data => Object.keys(data).length > 0, "At least one field is required");

module.exports = {
    updateMe,
};
