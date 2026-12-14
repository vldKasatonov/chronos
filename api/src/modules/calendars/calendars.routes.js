const {Router} = require("express");

const authenticate = require("../../middlewares/authenticate");
const validate = require("../../middlewares/validate");
const schemas = require("./calendars.schemas");
const controller = require("./calendars.controller");

const router = Router();

router.use(authenticate);

router.get(
    "/",
    controller.list
);

router.post(
    "/",
    validate(schemas.createCalendar),
    controller.createCalendar
);

router.get(
    "/:id",
    validate(schemas.calendarIdParams, "params"),
    controller.getCalendar
);

router.patch(
    "/:id",
    validate(schemas.realCalendarParams, "params"),
    validate(schemas.updateCalendar),
    controller.updateCalendar
);

router.delete(
    "/:id",
    validate(schemas.realCalendarParams, "params"),
    controller.deleteCalendar
);

router.patch(
    "/:id/visibility",
    validate(schemas.calendarIdParams, "params"),
    validate(schemas.setVisibility),
    controller.setVisibility
);

router.post(
    "/:id/members",
    validate(schemas.realCalendarParams, "params"),
    validate(schemas.addMember),
    controller.addMember
);

router.patch(
    "/:id/members/:userId",
    validate(schemas.memberParams, "params"),
    validate(schemas.updateMember),
    controller.updateMember
);

router.delete(
    "/:id/members/:userId",
    validate(schemas.memberParams, "params"),
    controller.removeMember
);

router.delete(
    "/:id/invites/:email",
    validate(schemas.inviteParams, "params"),
    controller.removeInvite
);

module.exports = router;
