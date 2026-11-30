const { Schema, model } = require('mongoose');

const UserSchema = new Schema({ // TODO change user fields
    email: {type: String, unique: true, required: true},
    login: {type: String, unique: true, required: true},
    password: {type: String, required: true},
    isActivated: {type: Boolean, required: true},
})

module.exports = model('User', UserSchema);