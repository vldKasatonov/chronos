const createHttpError = require("http-errors");
const pushService = require("./push.service");

class NotificationsController {
    async publicKey(req, res, next) {
        try {
            if (!pushService.isEnabled) {
                throw createHttpError.ServiceUnavailable("Push notifications are not configured");
            }
            res.json({ public_key: pushService.publicKey });
        } catch (err) {
            next(err);
        }
    }

    async subscribe(req, res, next) {
        try {
            if (!pushService.isEnabled) {
                throw createHttpError.ServiceUnavailable("Push notifications are not configured");
            }
            await pushService.subscribe(req.user.id, req.body);
            res.status(201).json({ message: "Subscribed" });
        } catch (err) {
            next(err);
        }
    }

    async unsubscribe(req, res, next) {
        try {
            await pushService.unsubscribe(req.user.id, req.body.endpoint);
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    }
}

module.exports = new NotificationsController();
