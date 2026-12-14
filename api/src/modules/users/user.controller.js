const userService = require("./user.service");

class UserController {
    async me(req, res, next) {
        try {
            res.json(await userService.getById(req.user.id));
        } catch (err) {
            next(err);
        }
    }

    async updateMe(req, res, next) {
        try {
            res.json(await userService.update(req.user.id, req.body));
        } catch (err) {
            next(err);
        }
    }
}

module.exports = new UserController();
