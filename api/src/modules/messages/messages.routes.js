const { Router } = require("express");

const validate = require("../../middlewares/validate");
const schemas = require("./messages.schemas");
const controller = require("./messages.controller");

// Mounted in events.routes.js as /events/:id/messages (authenticate and :id validation come from there).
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
