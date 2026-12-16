const { Schema, model } = require('mongoose');
const { AVATARS } = require('./avatars');

const UserSchema = new Schema({
    first_name: { type: String, required: true },
    last_name: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password_hash: { type: String, required: true, select: false },
    is_verified: { type: Boolean, default: false },
    // ISO 3166-1 alpha-2 country code, the source of the national holidays calendar.
    region: { type: String, required: true, default: "UA", uppercase: true, match: /^[A-Z]{2}$/ },
    // Accounts created before the avatars have none: the client shows the first letter of the name.
    avatar: { type: String, enum: AVATARS },
    is_holidays_hidden: { type: Boolean, default: false },
    // Color of the national holidays calendar, null = the default one.
    holidays_color: { type: String, default: null, match: /^#[0-9a-fA-F]{6}$/ },
    // IANA name, for example "Europe/Kyiv". Comes from the browser, the emails show the time in it. null = not known yet.
    time_zone: { type: String, default: null },
    // Reminder emails can be turned off, push notifications are controlled by the browser subscription.
    email_notifications: { type: Boolean, default: true },
});

module.exports = model('User', UserSchema);
