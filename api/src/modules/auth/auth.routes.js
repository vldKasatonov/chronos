const { Router } = require("express");

const validate = require("../../middlewares/validate");
const schemas = require("./auth.schemas");
const controller = require("./auth.controller");
const pendingVerification = require("./pendingVerification");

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

// The account being confirmed comes from the confirmation cookie set on sign-up or sign-in, never from the body.
router.get(
    '/verification',
    pendingVerification.require,
    controller.verificationStatus
);

router.post(
    '/verify-email',
    pendingVerification.require,
    validate(schemas.verifyEmail),
    controller.verifyEmail
);

router.post(
    '/resend-otp',
    pendingVerification.require,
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