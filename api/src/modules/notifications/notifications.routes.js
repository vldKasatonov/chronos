const { Router } = require("express");

const authenticate = require("../../middlewares/authenticate");
const validate = require("../../middlewares/validate");
const schemas = require("./notifications.schemas");
const controller = require("./notifications.controller");

const router = Router();

router.use(authenticate);

router.get(
    "/",
    controller.list
);

router.patch(
    "/read",
    validate(schemas.markRead),
    controller.markRead
);

router.get(
    "/push/public-key",
    controller.publicKey
);

router.post(
    "/push/subscriptions",
    validate(schemas.subscribe),
    controller.subscribe
);

router.delete(
    "/push/subscriptions",
    validate(schemas.unsubscribe),
    controller.unsubscribe
);

module.exports = router;
