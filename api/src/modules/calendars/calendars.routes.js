const {Router} = require("express");

const validate = require("../../middlewares/validate");
const schemas = require("./calendars.schemas");
const controller = require("./calendars.controller");

const router = Router();

router.post(
    "/",
    validate(schemas.createCalendar),
    controller.createCalendar
);

module.exports = router;