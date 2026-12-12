const { Router } = require("express");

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

router.post(
    '/refresh',
    controller.refresh
);

router.post(
    '/verify-email',
    validate(schemas.verifyEmail),
    controller.verifyEmail
);

router.post(
    '/resend-otp',
    validate(schemas.resendOtp),
    controller.resendOtp
);

router.post(
    '/forgot-password',
    validate(schemas.forgotPassword),
    controller.forgotPassword
);

router.post(
    '/reset-password',
    validate(schemas.resetPassword),
    controller.resetPassword
);

module.exports = router;