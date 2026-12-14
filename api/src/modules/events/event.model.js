const { model, Schema } = require("mongoose");
const { CATEGORIES, ATTENDEE_STATUSES } = require("./event.constants");

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const attendeeSchema = new Schema(
    {
        email: { type: String, required: true, lowercase: true },
        // Filled when the invited person has an account (at invite time or at the first RSVP).
        user_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
        status: { type: String, enum: Object.values(ATTENDEE_STATUSES), default: ATTENDEE_STATUSES.PENDING },
        invited_at: { type: Date, default: Date.now }
    },
    { _id: false }
);

/**
 * Times are stored in UTC.
 * All-day event: start_at = 00:00:00.000Z of the first day, end_at = 23:59:59.999Z of the last day (inclusive).
 * Reminder: end_at === start_at.
 */
const eventSchema = new Schema({
    calendar_id: { type: Schema.Types.ObjectId, ref: "Calendar", required: true },
    creator_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    category: { type: String, enum: Object.values(CATEGORIES), required: true },
    start_at: { type: Date, required: true },
    end_at: { type: Date, required: true },
    is_all_day: { type: Boolean, default: false },
    // null = use the color of the calendar
    color: { type: String, default: null, match: [HEX_COLOR_REGEX, "Invalid color format."] },
    location: { type: String, default: "" },
    // Minutes before start_at when the user must be notified.
    reminders: { type: [Number], default: [] },
    // Tasks only.
    is_completed: { type: Boolean, default: false },
    attendees: { type: [attendeeSchema], default: [] },
    // Scheduler state, see notifications/reminder.utils.js
    reminders_sent: { type: [Number], default: [] },
    next_reminder_at: { type: Date, default: null },
    // Public link of the event. Absent (not null) when sharing is off: a unique sparse index allows many absent values.
    share_token: { type: String, unique: true, sparse: true }
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });

eventSchema.index({ calendar_id: 1, start_at: 1, end_at: 1 });
eventSchema.index({ "attendees.user_id": 1, start_at: 1 });
eventSchema.index({ "attendees.email": 1, start_at: 1 });
eventSchema.index({ next_reminder_at: 1 });

module.exports = model("Event", eventSchema);
