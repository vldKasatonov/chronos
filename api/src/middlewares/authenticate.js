const createHttpError = require("http-errors");
const tokenService = require("../modules/token/token.service");

module.exports = (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    if (scheme !== "Bearer" || !token) {
        throw createHttpError.Unauthorized();
    }
    const payload = tokenService.verifyAccessToken(token);
    if (!payload) {
        throw createHttpError.Unauthorized();
    }
    req.user = { id: payload.sub };
    next();
};
