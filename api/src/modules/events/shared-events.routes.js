const { Router } = require("express");

const authenticate = require("../../middlewares/authenticate");
const validate = require("../../middlewares/validate");
const schemas = require("./events.schemas");
const controller = require("./events.controller");

const router = Router();

router.get(
    "/:token",
    validate(schemas.sharedParams, "params"),
    controller.getShared
);

router.post(
    "/:token/join",
    authenticate,
    validate(schemas.sharedParams, "params"),
    controller.joinShared
);

module.exports = router;
