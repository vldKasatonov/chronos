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
}

module.exports = new AuthService();