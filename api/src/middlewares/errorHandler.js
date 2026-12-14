const createHttpError = require("http-errors");
const { ZodError } = require("zod");
const { Error: MongooseError } = require("mongoose");
const { createLogger } = require("../utils/logger");

const logger = createLogger("error");

const context = req => ({ reqId: req.id, method: req.method, url: req.originalUrl, userId: req.user?.id });

// The only place where errors are logged and turned into a response: controllers just call next(err).
module.exports = (err, req, res, _next) => {
    if (createHttpError.isHttpError(err)) {
        if (err.status >= 500) {
            logger.error({ err, ...context(req) }, "request failed");
            // 502 / 503 / 504 are raised on purpose (external service is down, feature is off): the client may see why.
            const isExpected = [502, 503, 504].includes(err.status);
            return res.status(err.status).json({error: isExpected ? err.message : "Internal Server Error"});
        }
        // The "http" logger already writes the status of the request (warn), here only the reason, for debugging.
        logger.debug({ status: err.status, message: err.message, ...context(req) }, "request rejected");
        // An error raised with a string `code` ({ code: "CODE_EXPIRED" }) passes it on, for clients that act on it.
        return res.status(err.status).json({
            error: err.message,
            ...(typeof err.code === "string" && { code: err.code }),
        });
    }
    if (err instanceof ZodError) {
        logger.debug({ issues: err.issues.length, ...context(req) }, "validation failed");
        return res.status(400).json({errors: err.issues});
    }
    if (err instanceof MongooseError.CastError) {
        logger.debug({ path: err.path, ...context(req) }, "invalid identifier");
        return res.status(400).json({error: `Invalid ${err.path}`});
    }
    logger.error({ err, ...context(req) }, "unhandled error");
    res.status(500).json({error: "Internal Server Error"});
};
