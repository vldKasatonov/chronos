const { Schema, model } = require("mongoose");

// One document = all public holidays of one country for one year, as received from the external API.
const HolidayCacheSchema = new Schema({
    country: { type: String, required: true, uppercase: true },
    year: { type: Number, required: true },
    holidays: {
        type: [new Schema({
            date: { type: String, required: true },
            local_name: { type: String, required: true },
            name: { type: String, required: true },
        }, { _id: false })],
        default: [],
    },
    // No TTL index on purpose: an outdated document is still better than nothing when the API is down.
    fetched_at: { type: Date, required: true },
});

HolidayCacheSchema.index({ country: 1, year: 1 }, { unique: true });

module.exports = model("HolidayCache", HolidayCacheSchema);
