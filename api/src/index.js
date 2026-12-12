require("dotenv").config({ quiet: true });
const app = require("./app");
const connectToDB = require("./config/db");
const { disconnectFromDB } = connectToDB;
const logger = require("./utils/logger");
const realtime = require("./realtime/socket");
const remindersScheduler = require("./modules/notifications/reminders.scheduler");

const PORT = process.env.PORT || 3000;
const SHUTDOWN_TIMEOUT_MS = 10000;

const run = async () => {
    try {
        await connectToDB();
        logger.info("server connected to MongoDB");
        const api = app.listen(PORT, "0.0.0.0", () =>
            logger.info({ port: PORT }, `server is running on http://localhost:${PORT}`)
        );
        realtime.init(api);
        remindersScheduler.start();
        api.on("error", err => {
            logger.fatal({ err }, "server error occurred, shutting down");
            process.exit(1);
        });

        // docker stop sends SIGTERM: finish current requests, close the DB, then exit.
        const shutdown = signal => {
            logger.info({ signal }, "shutting down");
            setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
            remindersScheduler.stop();
            // io.close() also closes the HTTP server and disconnects the sockets, otherwise they would keep it open.
            realtime.close()
                .catch(err => logger.error({ err }, "failed to close sockets"))
                .then(() => disconnectFromDB())
                .catch(err => logger.error({ err }, "failed to close MongoDB"))
                .finally(() => process.exit(0));
        };
        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));
    } catch (err) {
        logger.fatal({ err }, "failed to start server");
        process.exit(1);
    }
};

// The process state is unknown after these: log the reason and exit, Docker (restart: unless-stopped) starts a clean one.
process.on("uncaughtException", err => {
    logger.fatal({ err }, "uncaught exception");
    process.exit(1);
});
process.on("unhandledRejection", reason => {
    logger.fatal({ err: reason }, "unhandled promise rejection");
    process.exit(1);
});

void run();
