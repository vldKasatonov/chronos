const UserModel = require('./user.model');
const tokenService = require('../token/token.service');
const createHttpError = require('http-errors');

class UserService {
    async createUser({ email, login, password, isActivated }) {
        return await UserModel.create({ email, login, password, isActivated });
    }

    async activate(token) {
        const userData = tokenService.verifyActivationToken(token);
        if (!userData) {
            throw createHttpError(400, 'Incorrect or expired token');
        }

        const user = await UserModel.findById(userData.id);

        if (user.isActivated) {
            return user;
        }

        if (!user) {
            throw createHttpError(404, 'User not found');
        }

        user.isActivated = true;
        await user.save();

        return user;
    }
}

module.exports = new UserService();