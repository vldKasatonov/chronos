const { isValidObjectId } = require("mongoose");
const Calendar = require("./calendar.model");

class CalendarsService {
    async createMainCalendar(userId, userFullName) {
        if (!isValidObjectId(userId)) {
            throw new Error("Invalid user id.");
        }
        if (!userFullName) {
            throw new Error("Invalid user full name.");
        }

        const existingCalendar = await this.#findMainCalendar(userId);
        if (existingCalendar) {
            return existingCalendar;
        }

        try {
            return await Calendar.create({
                name: `${userFullName}'s Calendar`,
                type: "main",
                description: `The main calendar of ${userFullName}`,
                members: [{user_id: userId, role: "owner" }]
            });
        } catch (err) {
            console.error(err);
            throw new Error("Failed to create main calendar");
        }
    }

    #findMainCalendar(userId) {
        return Calendar.findOne({
            type: "main",
            members: { $elemMatch: { user_id: userId, role: "owner" } },
        });
    }
}

module.exports = new CalendarsService();