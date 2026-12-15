const createHttpError = require('http-errors');
const toUserDto = require("../../dtos/user.dto");
const UserModel = require('./user.model');
const holidaysService = require("../holidays/holidays.service");

class UserService {
    async getById(id) {
        const user = await UserModel.findById(id);
        if (!user) throw createHttpError.NotFound("User not found");
        
        return toUserDto(user);
    }

    async update(id, updates) {
        if (updates.region && await holidaysService.isSupportedCountry(updates.region) === false) {
            throw createHttpError.BadRequest("Country is not supported");
        }

        const user = await UserModel.findById(id);
        if (!user) throw createHttpError.NotFound("User not found");

        if (updates.username && await UserModel.exists({ username: updates.username, _id: { $ne: user._id } })) {
            throw createHttpError.Conflict("Username is already taken");
        }

        user.set(updates);
        try {
            await user.save();
        } catch (err) {
            // Somebody took the username between the check and the save.
            if (err.code === 11000) throw createHttpError.Conflict("Username is already taken");
            throw err;
        }

        return toUserDto(user);
    }
}

module.exports = new UserService();
