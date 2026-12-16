const pinoHttp = require("pino-http");
const crypto = require("crypto");
const logger = require("../utils/logger");

module.exports = pinoHttp({
    logger: logger.child({ module: "http" }),
    genReqId: (req, res) => {
        const id = req.headers["x-request-id"] || crypto.randomUUID();
        res.setHeader("X-Request-Id", id);
        return id;
    },
    customLogLevel: (req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
    },
    customProps: req => ({ userId: req.user?.id }),
    autoLogging: { ignore: req => req.url === "/api/health" },
    serializers: {
        req: req => ({ id: req.id, method: req.method, url: req.url, ip: req.remoteAddress }),
        res: res => ({ statusCode: res.statusCode }),
    },
});
