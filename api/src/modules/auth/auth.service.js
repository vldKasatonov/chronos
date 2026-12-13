const bcrypt = require('bcrypt');
const createHttpError = require('http-errors');

const tokenService = require('../token/token.service');
const mailService = require('../mail/mail.service');
const otpService = require('../otp/otp.service');
const toUserDto = require('../../dtos/user.dto');
const UserModel = require('../users/user.model');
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
                password_hash: await bcrypt.hash(password, BCRYPT_ROUNDS),
            });
        } catch (err) {
            if (err.code === 11000) throw createHttpError.Conflict("Email or username is already in use");
            throw err;
        }

        // The main calendar is created together with the user. If it fails, the user can still sign up:
        // CalendarsService.list() creates a missing main calendar on the first request.
        try {
            await calendarsService.createMainCalendar(user._id, `${first_name} ${last_name}`);
        } catch (err) {
            logger.error({ err, userId: user.id }, "failed to create main calendar");
        }

        // The account is created even when the mail is down: the user asks for a new code later.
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
        // The same message and the same warning for "no such user" and "wrong password":
        // the client must not learn which accounts exist, but we want to see brute-force attempts.
        const isValid = user && await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
            logger.warn({ userId: user?.id }, "failed sign in");
            throw createHttpError.Unauthorized("Invalid username or password");
        }
        
        if (!user.is_verified) {
            throw createHttpError.Forbidden("Email is not verified");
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
            // A valid but already used refresh token means it was probably stolen: close all sessions of the user.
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

    async verifyEmail({ email, otp }) {
        const user = await UserModel.findOne({ email });
        if (!user) throw createHttpError.BadRequest("Invalid or expired code");
        if (user.is_verified) throw createHttpError.Conflict("Email is already verified");

        await otpService.verify(user._id, EMAIL_VERIFICATION, otp);
        await UserModel.updateOne({ _id: user._id }, { is_verified: true });
        user.is_verified = true;
        logger.info({ userId: user.id }, "email verified");

        // Invitations to calendars sent to this address before registration are accepted only now,
        // when the owner of the address has proven it.
        try {
            await calendarsService.claimPendingInvites(user);
        } catch (err) {
            logger.error({ err, userId: user.id }, "failed to claim pending calendar invites");
        }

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
        logger.info({ userId: user.id }, "password reset, all sessions revoked");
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