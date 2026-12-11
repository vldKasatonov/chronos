const bcrypt = require('bcrypt');
const createHttpError = require('http-errors');

const tokenService = require('../token/token.service');
const mailService = require('../mail/mail.service');
const otpService = require('../otp/otp.service');
const toUserDto = require('../../dtos/user.dto');
const UserModel = require('../users/user.model');
const calendarsService = require('../calendars/calendars.service');
const holidaysService = require('../holidays/holidays.service');
const BCRYPT_ROUNDS = 10;
const EMAIL_VERIFICATION = "email_verification";
const PASSWORD_RESET = "password_reset";

class AuthService {

    async signUp({ first_name, last_name, username, email, password, region }) {
        if (await holidaysService.isSupportedCountry(region) === false) {
            throw createHttpError.BadRequest("Country is not supported");
        }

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
            user = await UserModel.create({
                first_name,
                last_name,
                username,
                email,
                region,
                password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS),
            });
        } catch (err) {
            if (err.code === 11000) throw createHttpError.Conflict("Email or username is already in use");
            throw err;
        }

        try {
            await calendarsService.createMainCalendar(user._id, `${first_name} ${last_name}`);
        } catch (err) {
            console.error("[AuthService.signUp] failed to create main calendar:", err);
        }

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

        const isValid = await bcrypt.compare(password, user.password_hash);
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

        const stored = await tokenService.consumeRefreshToken(refreshToken);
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
        const user = await UserModel.findOne({ email });
        if (!user) throw createHttpError.BadRequest("Invalid or expired code");
        if (user.is_verified) throw createHttpError.Conflict("Email is already verified");

        await otpService.verify(user._id, EMAIL_VERIFICATION, otp);
        await UserModel.updateOne({ _id: user._id }, { is_verified: true });
        user.is_verified = true;

        // try {
        //     await calendarsService.claimPendingInvites(user);
        // } catch (err) {
        //     logger.error({ err, userId: user.id }, "failed to claim pending calendar invites");
        // }

        return toUserDto(user);
    }

    async resendOtp({ email }) {
        const user = await UserModel.findOne({ email, is_verified: false });
        if (user) await this.#sendOtp(user, EMAIL_VERIFICATION);
    }
    
    async forgotPassword({ email }) {
        const user = await UserModel.findOne({ email, is_verified: true });
        if (user) await this.#sendOtp(user, PASSWORD_RESET);
    }

    async resetPassword({ email, otp, password }) {
        const user = await UserModel.findOne({ email, is_verified: true });
        if (!user) throw createHttpError.BadRequest("Invalid or expired code");

        await otpService.verify(user._id, PASSWORD_RESET, otp);
        await UserModel.updateOne(
            { _id: user._id },
            { password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS) },
        );
        await tokenService.revokeAllForUser(user._id);
    }

    async #sendOtp(user, purpose) {
        const code = await otpService.issue(user._id, purpose);
        if (!code) return;
        
        try {
            await mailService.sendOtp(user.email, code, purpose, 10);
        } catch (err) {
            await otpService.revoke(user._id, purpose);
            throw err;
        }
    }
}

module.exports = new AuthService();