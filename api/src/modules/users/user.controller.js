const createHttpError = require("http-errors");
const authService = require('./auth.service');
const userService = require("./user.service");

class UserController {
    async activate(req, res, next) {
        try {
            const { token } = req.params;
            await userService.activate(token);

            return res.redirect(process.env.CLIENT_BASE_URL);
        } catch (e) {
            next(e);
        }
    }
}