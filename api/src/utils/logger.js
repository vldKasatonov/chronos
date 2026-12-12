const pino = require("pino");

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const LEVEL = process.env.LOG_LEVEL || (IS_PRODUCTION ? "info" : "debug");

// Values under these paths are replaced with "[REDACTED]" in every log line,
// so secrets can't leak even if somebody logs a whole request or body by accident.
const REDACT_PATHS = [
    "password",
    "otp",
    "code",
    "token",
    "accessToken",
    "refreshToken",
    "*.password",
    "*.otp",
    "*.token",
    "req.headers.authorization",
    "req.headers.cookie",
    "res.headers[\"set-cookie\"]",
];

const logger = pino({
    level: LEVEL,
    base: { service: "chronos-api" },
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: { paths: REDACT_PATHS, censor: "[REDACTED]" },
    // Human readable output for local development, JSON lines for production (Docker / log collectors).
    transport: IS_PRODUCTION
        ? undefined
        : { target: "pino-pretty", options: { colorize: true, ignore: "pid,hostname,service" } },
});

/**
 * Creates a logger bound to a module name, e.g. createLogger("auth").
 * Every line from it contains { module: "auth" }, which makes filtering trivial.
 */
const createLogger = module => logger.child({ module });

module.exports = logger;
module.exports.createLogger = createLogger;
