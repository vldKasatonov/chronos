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
    '/sign-in',
    validate(schemas.signIn),
    controller.signIn
);

router.post(
    '/sign-out',
    controller.signOut
);

router.get(
    '/refresh',
    controller.refresh
);

module.exports = router;