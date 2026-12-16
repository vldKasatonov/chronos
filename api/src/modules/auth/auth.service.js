const bcrypt = require('bcrypt');
const createHttpError = require('http-errors');

const tokenService = require('../token/token.service');
const mailService = require('../mail/mail.service');
const otpService = require('../otp/otp.service');
const pendingVerification = require('./pendingVerification');
const toUserDto = require('../../dtos/user.dto');
const UserModel = require('../users/user.model');
const { randomAvatar } = require('../users/avatars');
const calendarsService = require('../calendars/calendars.service');
const holidaysService = require('../holidays/holidays.service');
const { createLogger } = require('../../utils/logger');

const logger = createLogger("auth");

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
                avatar: randomAvatar(),
                password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS),
            });
        } catch (err) {
            if (err.code === 11000) throw createHttpError.Conflict("Email or username is already in use");
            throw err;
        }

        try {
            await calendarsService.createMainCalendar(user._id, `${first_name} ${last_name}`);
        } catch (err) {
            logger.error({ err, userId: user.id }, "failed to create main calendar");
        }

        let verificationSent = true;
        try {
            await this.#sendOtp(user, EMAIL_VERIFICATION);
        } catch (err) {
            verificationSent = false;
            logger.error({ err, userId: user.id }, "failed to send verification code");
        }

        logger.info({ userId: user.id, region }, "user signed up");
        return { ...toUserDto(user), verification_sent: verificationSent };
    }

    async signIn({ identifier, password }) {
        const user = await UserModel.findOne({ $or: [{ username: identifier }, { email: identifier }] })
            .select("+password_hash");
        const isValid = user && await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
            logger.warn({ userId: user?.id }, "failed sign in");
            throw createHttpError.Unauthorized("Invalid username or password");
        }

        if (!user.is_verified) {
            if (!await otpService.hasActive(user._id, EMAIL_VERIFICATION)) {
                try {
                    await this.#sendOtp(user, EMAIL_VERIFICATION);
                } catch (err) {
                    logger.error({ err, userId: user.id }, "failed to send verification code");
                }
            }
            throw createHttpError(403, "Email is not verified", { pendingUserId: user.id });
        }

        const tokens = tokenService.generateTokens(user._id);
        await tokenService.saveRefreshToken(user._id, tokens.refreshToken);
        
        logger.info({ userId: user.id }, "user signed in");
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
            logger.warn({ userId: payload.sub }, "refresh token reuse detected, all sessions revoked");
            await tokenService.revokeAllForUser(payload.sub);
            throw createHttpError.Unauthorized();
        }

        const user = await UserModel.findById(payload.sub);
        if (!user) throw createHttpError.Unauthorized();

        const tokens = tokenService.generateTokens(user._id);
        await tokenService.saveRefreshToken(user._id, tokens.refreshToken);
        
        return { ...tokens, user: toUserDto(user) };
    }

    async #pendingUser(userId) {
        const user = await UserModel.findById(userId);
        if (!user) throw createHttpError.Unauthorized(pendingVerification.EXPIRED_MESSAGE);
        if (user.is_verified) throw createHttpError.Conflict("Email is already verified");
        return user;
    }

    async getVerificationStatus(userId) {
        const user = await this.#pendingUser(userId);
        return {
            email: user.email,
            code_active: await otpService.hasActive(user._id, EMAIL_VERIFICATION),
            resend_in: await otpService.resendIn(user._id, EMAIL_VERIFICATION),
        };
    }

    async verifyEmail({ userId, otp }) {
        const user = await this.#pendingUser(userId);

        await otpService.verify(user._id, EMAIL_VERIFICATION, otp, { detailed: true });
        await UserModel.updateOne({ _id: user._id }, { is_verified: true });
        user.is_verified = true;
        logger.info({ userId: user.id }, "email verified");

        try {
            await calendarsService.claimPendingInvites(user);
        } catch (err) {
            logger.error({ err, userId: user.id }, "failed to claim pending calendar invites");
        }

        return toUserDto(user);
    }

    async resendOtp({ userId }) {
        const user = await this.#pendingUser(userId);
        const sent = await this.#sendOtp(user, EMAIL_VERIFICATION);
        return { sent, resend_in: await otpService.resendIn(user._id, EMAIL_VERIFICATION) };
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
        logger.info({ userId: user.id }, "password reset, all sessions revoked");
    }

    async #sendOtp(user, purpose) {
        const code = await otpService.issue(user._id, purpose);
        if (!code) return false;

        try {
            await mailService.sendOtp(user.email, code, purpose, 10);
        } catch (err) {
            await otpService.revoke(user._id, purpose);
            throw err;
        }
        return true;
    }
}

module.exports = new AuthService();