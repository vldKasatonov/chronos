const {Router} = require("express");

const validate = require("../../middlewares/validate");
const schemas = require("./auth.schemas");
const controller = require("./auth.controller");

const router = Router();

router.post(
    "/sign-up",
    validate(schemas.signUp),
    controller.signUp
);

router.post(
    '/login',
    validate(schemas.login),
    controller.login
);

router.post(
    '/logout',
    controller.logout
);

router.get(
    '/refresh',
    controller.refresh
);

module.exports = router;