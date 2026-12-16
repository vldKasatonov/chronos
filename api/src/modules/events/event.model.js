const { model, Schema } = require("mongoose");
const { CATEGORIES, ATTENDEE_STATUSES } = require("./event.constants");

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const attendeeSchema = new Schema(
    {
        email: { type: String, required: true, lowercase: true },
        user_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
        status: { type: String, enum: Object.values(ATTENDEE_STATUSES), default: ATTENDEE_STATUSES.PENDING },
        invited_at: { type: Date, default: Date.now }
    },
    { _id: false }
);

const eventSchema = new Schema({
    calendar_id: { type: Schema.Types.ObjectId, ref: "Calendar", required: true },
    creator_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    category: { type: String, enum: Object.values(CATEGORIES), required: true, immutable: true },
    start_at: { type: Date, required: true },
    end_at: { type: Date, required: true },
    color: { type: String, default: null, match: [HEX_COLOR_REGEX, "Invalid color format."] },
    location: { type: String, default: "" },
    reminders: { type: [Number], default: [] },
    is_all_day: { type: Boolean, default: false },
    is_completed: { type: Boolean, default: false },
    attendees: { type: [attendeeSchema], default: [] },
    reminders_sent: { type: [Number], default: [] },
    next_reminder_at: { type: Date, default: null },
    share_token: { type: String, unique: true, sparse: true }
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });

eventSchema.index({ calendar_id: 1, start_at: 1, end_at: 1 });
eventSchema.index({ "attendees.user_id": 1, start_at: 1 });
eventSchema.index({ "attendees.email": 1, start_at: 1 });
eventSchema.index({ next_reminder_at: 1 });

module.exports = model("Event", eventSchema);
