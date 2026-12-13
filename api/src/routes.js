const { Router } = require("express");
const mongoose = require("mongoose");

const authRoutes = require("./modules/auth/auth.routes");
const userRoutes = require("./modules/users/user.routes");
const calendarsRoutes = require("./modules/calendars/calendars.routes");
const eventsRoutes = require("./modules/events/events.routes");
const holidaysRoutes = require("./modules/holidays/holidays.routes");
const notificationsRoutes = require("./modules/notifications/notifications.routes");
const sharedEventsRoutes = require("./modules/events/shared-events.routes");

const router = Router();

// Used by Docker / load balancers: 200 only when the database is connected.
router.get("/health", (req, res) => {
    const isDbReady = mongoose.connection.readyState === 1;
    res.status(isDbReady ? 200 : 503).json({ status: isDbReady ? "ok" : "unavailable" });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/calendars", calendarsRoutes);
router.use("/events", eventsRoutes);
router.use("/holidays", holidaysRoutes);
router.use("/notifications", notificationsRoutes);
router.use("/shared/events", sharedEventsRoutes);

module.exports = router;
