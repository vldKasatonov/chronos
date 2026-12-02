const createHttpError = require("http-errors");

class CalendarsController {
    async createCalendar(req, res, next) {
        try {
            return next(createHttpError.NotImplemented());
        } catch (err) {
            console.error(err);
            next(createHttpError.InternalServerError());
        }
    }
}

module.exports = new CalendarsController();