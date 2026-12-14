const pinoHttp = require("pino-http");
const crypto = require("crypto");
const logger = require("../utils/logger");

// One line per finished request: method, url, status, duration, request id, user id.
module.exports = pinoHttp({
    logger: logger.child({ module: "http" }),
    genReqId: (req, res) => {
        const id = req.headers["x-request-id"] || crypto.randomUUID();
        res.setHeader("X-Request-Id", id);
        return id;
    },
    // The level depends on the outcome, so alerts can be set on "error" only.
    customLogLevel: (req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
    },
    customProps: req => ({ userId: req.user?.id }),
    // Health checks run every few seconds and would drown useful lines.
    autoLogging: { ignore: req => req.url === "/api/health" },
    // Do not dump every header into the log: only what helps to debug.
    serializers: {
        req: req => ({ id: req.id, method: req.method, url: req.url, ip: req.remoteAddress }),
        res: res => ({ statusCode: res.statusCode }),
    },
});
