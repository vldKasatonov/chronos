const createHttpError = require("http-errors");
const authService = require('./auth.service');

class AuthController {
    async signUp(req, res, next) {
        try {
            const user = await authService.signUp(req.body);
            res.status(201).json(user);
        } catch (err) {
            console.error(err);
            next(err);
        }
    }

    async signIn(req, res, next) {
        try {
            const { refreshToken, ...userData } = await authService.signIn(req.body);
            res.cookie('refreshToken', refreshToken, { maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly: true });
            return res.json(userData);
        } catch (err) {
            console.log(err);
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
            console.log(err);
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

    async verifyEmail(req, res, next) {
        try {
            res.json(await authService.verifyEmail(req.body));
        } catch (err) {
            console.log(err);
            next(err);
        }
    }

    async resendOtp(req, res, next) {
        try {
            await authService.resendOtp(req.body);
            res.json({ message: "If the account exists and is not verified, a new code has been sent" });
        } catch (err) {
            console.log(err);
            next(err);
        }
    }

    async forgotPassword(req, res, next) {
        try {
            await authService.forgotPassword(req.body);
            res.json({ message: "If the account exists, a reset code has been sent" });
        } catch (err) {
            console.log(err);
            next(err);
        }
    }

    async resetPassword(req, res, next) {
        try {
            await authService.resetPassword(req.body);
            res.json({ message: "Password has been changed" });
        } catch (err) {
            console.log(err);
            next(err);
        }
    }
}

module.exports = new AuthController();