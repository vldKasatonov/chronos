const bcrypt = require('bcrypt');

const tokenService = require('../token/token.service');
const mailService = require('../mail/mail.service')
// ? const userService = require('../users/user.service');
const UserDto = require('../../dtos/user.dto');
const UserModel = require('../users/user.model');

class AuthService {
    async registration(email, login, password) {
        const candidate = await UserModel.findOne({email});
        if (candidate) {
            throw new Error("[AuthService.registration()]"); // TODO: finish the error message
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const user = await UserModel.create({
            email: email,
            login: login,
            password: passwordHash,
            isActivated: false
        });

        const userDto = UserDto(user)
        const tokens = tokenService.generateTokens({...userDto});
        await tokenService.saveToken(userDto.id, tokens.refreshToken);
        
        await mailService.sendActivationMail(email, tokenService.generateActivationToken({...userDto}));

        return {
            ...tokens,
            user: userDto
        }
    }

    async login(email, password) {
        const user = await UserModel.findOne({email});
        if (!user) {
            throw new Error();
        }

        const isPasswordsEqual = await bcrypt.compare(password, user.password);

        if (!isPasswordsEqual) {
            throw new Error();
        }

        const userDto = new UserDto(user);
        const tokens = await tokenService.generateTokens({...userDto});
        
        await tokenService.saveToken(userDto.id, tokens.refreshToken);

        return {
            ...tokens,
            userDto
        };
    }

    async logout(refreshToken) {
        const token = await tokenService.removeToken(refreshToken);
        return token;
    }

    async refresh(refreshToken) {
        
    }
}

module.exports = new AuthService();