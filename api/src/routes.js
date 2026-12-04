const { Router } = require("express");

const authRoutes = require("./modules/auth/auth.routes");
const calendarsRoutes = require("./modules/calendars/calendars.routes");

const router = Router();

router.use("/auth", authRoutes);
router.use("/calendars", calendarsRoutes);

module.exports = router;