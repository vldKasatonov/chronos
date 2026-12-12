const { Router } = require("express");

const authenticate = require("../../middlewares/authenticate");
const validate = require("../../middlewares/validate");
const schemas = require("./holidays.schemas");
const controller = require("./holidays.controller");

const router = Router();

// Public: the registration form needs the list before the user exists.
router.get(
    "/countries",
    controller.countries
);

router.get(
    "/",
    authenticate,
    validate(schemas.listHolidays, "query"),
    controller.list
);

module.exports = router;
