const pino = require("pino");

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const LEVEL = process.env.LOG_LEVEL || (IS_PRODUCTION ? "info" : "debug");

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
    transport: IS_PRODUCTION
        ? undefined
        : { target: "pino-pretty", options: { colorize: true, ignore: "pid,hostname,service" } },
});

const createLogger = module => logger.child({ module });

module.exports = logger;
module.exports.createLogger = createLogger;
