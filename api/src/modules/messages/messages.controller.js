const messagesService = require("./messages.service");

class MessagesController {
    async list(req, res, next) {
        try {
            res.json(await messagesService.list(req.user.id, req.params.id, req.query));
        } catch (err) {
            next(err);
        }
    }

    async send(req, res, next) {
        try {
            res.status(201).json(await messagesService.send(req.user.id, req.params.id, req.body.text));
        } catch (err) {
            next(err);
        }
    }
}

module.exports = new MessagesController();
