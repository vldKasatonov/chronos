const eventsService = require("./events.service");

class EventsController {
    async list(req, res, next) {
        try {
            res.json(await eventsService.list(req.user.id, req.query));
        } catch (err) {
            next(err);
        }
    }

    async getEvent(req, res, next) {
        try {
            res.json(await eventsService.getById(req.user.id, req.params.id));
        } catch (err) {
            next(err);
        }
    }

    async createEvent(req, res, next) {
        try {
            res.status(201).json(await eventsService.create(req.user.id, req.body));
        } catch (err) {
            next(err);
        }
    }

    async updateEvent(req, res, next) {
        try {
            res.json(await eventsService.update(req.user.id, req.params.id, req.body));
        } catch (err) {
            next(err);
        }
    }

    async deleteEvent(req, res, next) {
        try {
            await eventsService.remove(req.user.id, req.params.id);
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    }

    async addAttendees(req, res, next) {
        try {
            res.status(201).json(await eventsService.addAttendees(req.user.id, req.params.id, req.body.emails));
        } catch (err) {
            next(err);
        }
    }

    async removeAttendee(req, res, next) {
        try {
            res.json(await eventsService.removeAttendee(req.user.id, req.params.id, req.params.email));
        } catch (err) {
            next(err);
        }
    }

    async shareEvent(req, res, next) {
        try {
            res.status(201).json(await eventsService.enableSharing(req.user.id, req.params.id));
        } catch (err) {
            next(err);
        }
    }

    async unshareEvent(req, res, next) {
        try {
            await eventsService.disableSharing(req.user.id, req.params.id);
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    }

    async getShared(req, res, next) {
        try {
            res.json(await eventsService.getShared(req.params.token));
        } catch (err) {
            next(err);
        }
    }

    async joinShared(req, res, next) {
        try {
            res.json(await eventsService.joinShared(req.user.id, req.params.token));
        } catch (err) {
            next(err);
        }
    }

    async respond(req, res, next) {
        try {
            res.json(await eventsService.respond(req.user.id, req.params.id, req.body.status));
        } catch (err) {
            next(err);
        }
    }
}

module.exports = new EventsController();
