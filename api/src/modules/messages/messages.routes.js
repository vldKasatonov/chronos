const { Router } = require("express");

const validate = require("../../middlewares/validate");
const schemas = require("./messages.schemas");
const controller = require("./messages.controller");

const router = Router({ mergeParams: true });

router.get(
    "/",
    validate(schemas.listMessages, "query"),
    controller.list
);

router.post(
    "/",
    validate(schemas.sendMessage),
    controller.send
);

module.exports = router;
