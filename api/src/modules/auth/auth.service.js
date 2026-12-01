const bcrypt = require('bcrypt');

const tokenService = require('../token/token.service');
const mailService = require('../mail/mail.service')
// ? const userService = require('../users/user.service');
const toUserDto = require('../../dtos/user.dto');
const UserModel = require('../users/user.model');


const EMAIL_VERIFICATION = "email_verification";
const PASSWORD_RESET = "password_reset";

class AuthService {

    async signUp({ first_name, last_name, username, email, password }) {
        const existing = await UserModel.findOne({ $or: [{ email }, { username }] })
            .select("email username")
            .lean();
        if (existing) {
            throw createHttpError.Conflict(
                existing.email === email ? "Email is already in use" : "Username is already taken",
            );
        }

        let user;
        try {
            user = await User.create({
                full_name: `${first_name} ${last_name}`,
                username,
                email,
                password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS),
            });
        } catch (err) {
            if (err.code === 11000) throw createHttpError.Conflict("Email or username is already in use");
            throw err;
        }

        // try {
        //     await calendarService.createDefault(user._id);
        // } catch (err) {
        //     await User.deleteOne({ _id: user._id }); 
        //     throw err;
        // }

        try {
            await this.#sendOtp(user, EMAIL_VERIFICATION);
        } catch (err) {
            console.error("[AuthService.signUp] failed to send OTP email:", err);
        }

        return toUserDto(user);
    }

    async signIn({ username, password }) {
        const user = await UserModel.findOne({ username }).select("+password_hash");
        if (!user) {
            throw createHttpError.Unauthorized("Invalid username or password");
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            throw createHttpError.Unauthorized("Invalid username or password");
        }
        
        if (!user.is_verified) {
            throw createHttpError.Forbidden("Email is not verified");
        }

        const tokens = tokenService.generateTokens(user._id);
        await tokenService.saveRefreshToken(user._id, tokens.refreshToken);

        
        return { ...tokens, user: toUserDto(user) };
    }

    async signOut(refreshToken) {
        if (refreshToken) await tokenService.consumeRefreshToken(refreshToken);
    }

    async refresh(refreshToken) {
        const payload = refreshToken && tokenService.verifyRefreshToken(refreshToken);
        if (!payload) throw createHttpError.Unauthorized(); 

        const stored = await tokenService.findToken(refreshToken);
        if (!stored) {
            await tokenService.revokeAllForUser(payload.sub);
            throw createHttpError.Unauthorized();
        }

        const user = await UserModel.findById(payload.sub);
        if (!user) throw createHttpError.Unauthorized();

        const tokens = tokenService.generateTokens(user._id);
        await tokenService.saveRefreshToken(user._id, tokens.refreshToken);

        
        return { ...tokens, user: toUserDto(user) };
    }

    async verifyEmail({ email, otp }) {
        const user = await User.findOne({ email });
        if (!user) throw createHttpError.BadRequest("Invalid or expired code");
        if (user.is_verified) throw createHttpError.Conflict("Email is already verified");

        await otpService.verify(user._id, EMAIL_VERIFICATION, otp);
        await UserModel.updateOne({ _id: user._id }, { is_verified: true });
        user.is_verified = true;

        return toUserDto(user);
    }

    async resendOtp({ email }) {
        const user = await User.findOne({ email, is_verified: false });
        if (user) await this.#sendOtp(user, EMAIL_VERIFICATION);
    }
    
    async forgotPassword({ email }) {
        const user = await User.findOne({ email, is_verified: true });
        if (user) await this.#sendOtp(user, PASSWORD_RESET);
    }

    async resetPassword({ email, otp, password }) {
        const user = await User.findOne({ email, is_verified: true });
        if (!user) throw createHttpError.BadRequest("Invalid or expired code");

        await otpService.verify(user._id, PASSWORD_RESET, otp);
        await User.updateOne(
            { _id: user._id },
            { password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS) },
        );
        await tokenService.revokeAllForUser(user._id);
    }

    async #sendOtp(user, purpose) {
        const code = await otpService.issue(user._id, purpose);
        if (!code) return;
        
        await mailService.sendOtp(user.email, code, purpose, 10);
    }
}

module.exports = new AuthService();