const { Schema, model } = require('mongoose');
const { AVATARS } = require('./avatars');

const UserSchema = new Schema({
    first_name: { type: String, required: true },
    last_name: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password_hash: { type: String, required: true, select: false },
    is_verified: { type: Boolean, default: false },
    region: { type: String, required: true, default: "UA", uppercase: true, match: /^[A-Z]{2}$/ },
    avatar: { type: String, enum: AVATARS },
    is_holidays_hidden: { type: Boolean, default: false },
    holidays_color: { type: String, default: null, match: /^#[0-9a-fA-F]{6}$/ },
    time_zone: { type: String, default: null },
    email_notifications: { type: Boolean, default: true },
});

module.exports = model('User', UserSchema);
