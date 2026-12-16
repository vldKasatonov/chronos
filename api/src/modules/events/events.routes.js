const { Router } = require("express");

const authenticate = require("../../middlewares/authenticate");
const validate = require("../../middlewares/validate");
const schemas = require("./events.schemas");
const controller = require("./events.controller");
const messagesRoutes = require("../messages/messages.routes");

const router = Router();

router.use(authenticate);

router.get(
    "/",
    validate(schemas.listEvents, "query"),
    controller.list
);

router.post(
    "/",
    validate(schemas.createEvent),
    controller.createEvent
);

router.get(
    "/:id",
    validate(schemas.eventParams, "params"),
    controller.getEvent
);

router.patch(
    "/:id",
    // The body is validated in the service: its fields depend on the category of the saved event.
    validate(schemas.eventParams, "params"),
    controller.updateEvent
);

router.delete(
    "/:id",
    validate(schemas.eventParams, "params"),
    controller.deleteEvent
);

router.post(
    "/:id/attendees",
    validate(schemas.eventParams, "params"),
    validate(schemas.addAttendees),
    controller.addAttendees
);

router.delete(
    "/:id/attendees/:email",
    validate(schemas.attendeeParams, "params"),
    controller.removeAttendee
);

router.post(
    "/:id/share",
    validate(schemas.eventParams, "params"),
    controller.shareEvent
);

router.delete(
    "/:id/share",
    validate(schemas.eventParams, "params"),
    controller.unshareEvent
);

// Chat of the event: GET / POST /events/:id/messages
router.use(
    "/:id/messages",
    validate(schemas.eventParams, "params"),
    messagesRoutes
);

router.patch(
    "/:id/rsvp",
    validate(schemas.eventParams, "params"),
    validate(schemas.rsvp),
    controller.respond
);

module.exports = router;
