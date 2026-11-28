const createHttpError = require("http-errors");
const authService = require('./auth.service');

class AuthController {
    async signUp(req, res, next) {
        try {
            const {email, login, password} = req.body;
            const userData = await authService.registration(email, login, password);
            res.cookie('refreshToken', userData.refreshToken, {maxAge: 15 * 24 * 60 * 60 * 1000, httpOnly});
            return res.json(userData);
        } catch (err) {
            console.error(err);
            next(createHttpError.InternalServerError());
        }
    }
}

module.exports = new AuthController();