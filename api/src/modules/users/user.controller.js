const userService = require("./user.service");

module.exports = {
    async me(req, res) {
        res.json(await userService.getById(req.user.id));
    },
};
