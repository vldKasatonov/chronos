const calendarsService = require("./calendars.service");

class CalendarsController {
    async list(req, res, next) {
        try {
            res.json(await calendarsService.list(req.user.id));
        } catch (err) {
            next(err);
        }
    }

    async createCalendar(req, res, next) {
        try {
            res.status(201).json(await calendarsService.create(req.user.id, req.body));
        } catch (err) {
            next(err);
        }
    }

    async getCalendar(req, res, next) {
        try {
            res.json(await calendarsService.getById(req.user.id, req.params.id));
        } catch (err) {
            next(err);
        }
    }

    async updateCalendar(req, res, next) {
        try {
            res.json(await calendarsService.update(req.user.id, req.params.id, req.body));
        } catch (err) {
            next(err);
        }
    }

    async deleteCalendar(req, res, next) {
        try {
            await calendarsService.remove(req.user.id, req.params.id);
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    }

    async setVisibility(req, res, next) {
        try {
            res.json(await calendarsService.setVisibility(req.user.id, req.params.id, req.body.is_hidden));
        } catch (err) {
            next(err);
        }
    }

    async addMember(req, res, next) {
        try {
            res.status(201).json(await calendarsService.addMember(req.user.id, req.params.id, req.body));
        } catch (err) {
            next(err);
        }
    }

    async updateMember(req, res, next) {
        try {
            res.json(await calendarsService.updateMemberRole(req.user.id, req.params.id, req.params.userId, req.body.role));
        } catch (err) {
            next(err);
        }
    }

    async removeMember(req, res, next) {
        try {
            await calendarsService.removeMember(req.user.id, req.params.id, req.params.userId);
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    }

    async removeInvite(req, res, next) {
        try {
            await calendarsService.removeInvite(req.user.id, req.params.id, req.params.email);
            res.status(204).end();
        } catch (err) {
            next(err);
        }
    }
}

module.exports = new CalendarsController();
