const createHttpError = require("http-errors");
const tokenService = require("../modules/token/token.service");

module.exports = (req, res, next) => {
    try {
        const [scheme, token] = (req.headers.authorization || "").split(" ");
        if (scheme !== "Bearer" || !token) {
            throw createHttpError.Unauthorized("Missing or invalid authorization scheme");
        }
        
        const payload = tokenService.verifyAccessToken(token);
        if (!payload) {
            throw createHttpError.Unauthorized("Invalid token");
        }
        
        req.user = { id: payload.sub };
        next();
    } catch (err) {
        if (createHttpError.isHttpError(err)) {
            return next(err);
        }
        return next(createHttpError.Unauthorized("Invalid or expired token"));
    }
};