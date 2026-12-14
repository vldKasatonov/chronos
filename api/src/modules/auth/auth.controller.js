const authService = require('./auth.service');
const pendingVerification = require('./pendingVerification');

class AuthController {
    async signUp(req, res, next) {
        try {
            const user = await authService.signUp(req.body);
            // This browser may now confirm the email without typing it again.
            pendingVerification.set(res, user.id);
            res.status(201).json(user);
        } catch (err) {
            next(err);
        }
    }

    async signIn(req, res, next) {
        try {
            const { refreshToken, ...userData } = await authService.signIn(req.body);
            res.cookie('refreshToken', refreshToken, { maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly: true });
            return res.json(userData);
        } catch (err) {
            // The right password for an account that is not confirmed: let this browser confirm it.
            if (err.pendingUserId) pendingVerification.set(res, err.pendingUserId);
            next(err);
        }
    }

    async signOut(req, res, next) {
        try {
            const { refreshToken } = req.cookies;
            await authService.signOut(refreshToken);
            res.clearCookie('refreshToken');
            return res.json({ message: "Signed out" });
        } catch (err) {
            next(err);
        }
    }

    async refresh(req, res, next) {
        try {
            const { refreshToken } = req.cookies;
            const { accessToken, refreshToken: newRefreshToken, user } = await authService.refresh(refreshToken);

            res.cookie('refreshToken', newRefreshToken, { maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly: true });
            res.json({ accessToken, user });
        } catch (err) {
            res.clearCookie('refreshToken');
            next(err);
        }
    }

    async verificationStatus(req, res, next) {
        try {
            res.json(await authService.getVerificationStatus(req.pendingUserId));
        } catch (err) {
            if (err.status === 401 || err.status === 409) pendingVerification.clear(res);
            next(err);
        }
    }

    async verifyEmail(req, res, next) {
        try {
            const user = await authService.verifyEmail({ userId: req.pendingUserId, otp: req.body.otp });
            pendingVerification.clear(res);
            res.json(user);
        } catch (err) {
            if (err.status === 401 || err.status === 409) pendingVerification.clear(res);
            next(err);
        }
    }

    async resendOtp(req, res, next) {
        try {
            const { sent, resend_in } = await authService.resendOtp({ userId: req.pendingUserId });
            res.json({
                message: sent ? "A new code has been sent" : "Please wait before asking for a new code",
                sent,
                resend_in,
            });
        } catch (err) {
            if (err.status === 401 || err.status === 409) pendingVerification.clear(res);
            next(err);
        }
    }

    async forgotPassword(req, res, next) {
        try {
            await authService.forgotPassword(req.body);
            res.json({ message: "If the account exists, a reset code has been sent" });
        } catch (err) {
            next(err);
        }
    }

    async resetPassword(req, res, next) {
        try {
            await authService.resetPassword(req.body);
            res.json({ message: "Password has been changed" });
        } catch (err) {
            next(err);
        }
    }
}

module.exports = new AuthController();
