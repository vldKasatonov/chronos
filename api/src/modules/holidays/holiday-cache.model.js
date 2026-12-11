const { Schema, model } = require("mongoose");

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
    
    fetched_at: { type: Date, required: true },
});

HolidayCacheSchema.index({ country: 1, year: 1 }, { unique: true });

module.exports = model("HolidayCache", HolidayCacheSchema);
