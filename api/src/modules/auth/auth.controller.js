const createHttpError = require("http-errors");
const authService = require('./auth.service');
const { ref } = require("node:process");

class AuthController {
    async signUp(req, res, next) {
        try {
            const user = await authService.signUp(req.body);
        res.status(201).json(user);
        } catch (err) {
            console.error(err);
            next(createHttpError.InternalServerError());
        }
    }

    async signIn(req, res, next) {
        try {
            const userData = await authService.login(req.body);
            res.cookie('refreshToken', userData.refreshToken, {maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly: true});
            return res.json(userData);
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }

    async signOut(req, res, next) {
        try {
            const { refreshToken } = req.cookies;
            await authService.logout(refreshToken);
            res.clearCookie('refreshToken');
            return res.json({ message: "Signed out" });
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }

    async refresh(req, res, next) {
        try {
            const { accessToken, refreshToken, user } = await authService.refresh(req.cookies);
            setRefreshCookie(res, refreshToken);
            res.json({ accessToken, user });
        } catch (err) {
            res.clearCookie(REFRESH_COOKIE, cookieOptions);
            throw err;
        }
    }

    async verifyEmail(req, res) {
        try{
            res.json(await authService.verifyEmail(req.body));
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }

    async resendOtp(req, res) {
        try {
            await authService.resendOtp(req.body);
            res.json({ message: "If the account exists and is not verified, a new code has been sent" });
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }

    async forgotPassword(req, res) {
        try {
            await authService.forgotPassword(req.body);
            res.json({ message: "If the account exists, a reset code has been sent" });
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }

    async resetPassword(req, res) {
        try {
            await authService.resetPassword(req.body);
            res.json({ message: "Password has been changed" });
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }
}

module.exports = new AuthController();