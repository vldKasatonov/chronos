const { Router } = require("express");
const authenticate = require("../../middlewares/authenticate");
const validate = require("../../middlewares/validate");
const schemas = require("./user.schemas");
const controller = require("./user.controller");

const router = Router();

router.use(authenticate);

router.get("/me", controller.me);

router.patch(
    "/me",
    validate(schemas.updateMe),
    controller.updateMe
);

module.exports = router;
