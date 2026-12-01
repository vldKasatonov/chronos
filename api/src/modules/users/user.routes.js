const { Router } = require("express");
const authenticate = require("../../middlewares/authenticate");
const controller = require("./user.controller");

const router = Router();

router.get("/me", authenticate, controller.me);

module.exports = router;
