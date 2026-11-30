const createHttpError = require("http-errors");
const authService = require('./auth.service');
const { ref } = require("node:process");

class AuthController {
    async signUp(req, res, next) {
        try {
            const {email, login, password} = req.body;
            const userData = await authService.registration(email, login, password);
            res.cookie('refreshToken', userData.refreshToken, {maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly: true});
            return res.json(userData);
        } catch (err) {
            console.error(err);
            next(createHttpError.InternalServerError());
        }
    }

    async login(req, res, next) {
        try {
            const {email, password} = req.body;
            const userData = await authService.login(email, password);
            res.cookie('refreshToken', userData.refreshToken, {maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly: true});
            return res.json(userData);
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }

    async logout(req, res, next) {
        try {
            const { refreshToken } = req.cookies;
            const token = await authService.logout(refreshToken);
            res.clearCookie('refreshToken');
            return res.json(token);
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }

    async refresh(req, res, next) {
        try {
            const { refreshToken } = req.cookies;
            const userData = await authService.refresh(refreshToken);
            res.cookie('refreshToken', userData.refreshToken, {maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly: true});
            return res.json(userData);
        } catch (err) {
            console.log(err);
            next(createHttpError.InternalServerError());
        }
    }
}

module.exports = new AuthController();