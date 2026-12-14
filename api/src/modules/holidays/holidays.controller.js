const holidaysService = require("./holidays.service");
const UserModel = require("../users/user.model");
const createHttpError = require("http-errors");

class HolidaysController {
    async countries(req, res, next) {
        try {
            res.json(await holidaysService.getCountries());
        } catch (err) {
            next(err);
        }
    }

    // Holidays of the user's region (or of the "country" from the query) for the whole year.
    async list(req, res, next) {
        try {
            const user = await UserModel.findById(req.user.id).select("region");
            if (!user) throw createHttpError.NotFound("User not found");

            const country = req.query.country ?? user.region;
            const holidays = await holidaysService.getForYear(country, req.query.year);
            res.json({ country, year: req.query.year, holidays });
        } catch (err) {
            next(err);
        }
    }
}

module.exports = new HolidaysController();
