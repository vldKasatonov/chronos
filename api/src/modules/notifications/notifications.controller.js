const createHttpError = require("http-errors");
const pushService = require("./push.service");
const notificationsService = require("./notifications.service");

class NotificationsController {
    async list(req, res, next) {
        try {
            res.json(await notificationsService.list(req.user.id));
        } catch (err) {
            next(err);
        }
    }

    async markRead(req, res, next) {
        try {
            await notificationsService.markRead(req.user.id, req.body.ids);
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    }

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
