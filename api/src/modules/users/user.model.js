const { Schema, model } = require('mongoose');

const UserSchema = new Schema({
    first_name: { type: String, required: true },
    last_name: { type: String, required: true },
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password_hash: { type: String, required: true, select: false },
    is_verified: { type: Boolean, default: false },
});

module.exports = model('User', UserSchema);