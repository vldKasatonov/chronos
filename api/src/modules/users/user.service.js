const createHttpError = require('http-errors');
const toUserDto = require("../../dtos/user.dto");
const UserModel = require('./user.model');

class UserService {
    async getById(id) {
        const user = await UserModel.findById(id);
        if (!user) throw createHttpError.NotFound("User not found");
        
        return toUserDto(user);
    }
}

module.exports = new UserService();