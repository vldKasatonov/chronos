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

        user.set(updates);
        await user.save();

        return toUserDto(user);
    }
}

module.exports = new UserService();
