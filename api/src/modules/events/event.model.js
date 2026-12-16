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
 * Arrangement: from start_at to end_at.
 * Reminder: a moment, end_at === start_at. One of the whole day has no hour of its own: its moment is only
 * when to notify, the morning in the time zone of the author.
 * Task: the due date, start_at = 00:00:00.000Z and end_at = 23:59:59.999Z of that day.
 * The category is set once, when the event is created.
 */
const eventSchema = new Schema({
    calendar_id: { type: Schema.Types.ObjectId, ref: "Calendar", required: true },
    creator_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    category: { type: String, enum: Object.values(CATEGORIES), required: true, immutable: true },
    start_at: { type: Date, required: true },
    end_at: { type: Date, required: true },
    // null = use the color of the calendar
    color: { type: String, default: null, match: [HEX_COLOR_REGEX, "Invalid color format."] },
    // Arrangements only.
    location: { type: String, default: "" },
    // Minutes before start_at when the user must be notified. Always [0] for a reminder, empty for a task.
    reminders: { type: [Number], default: [] },
    // Reminders only.
    is_all_day: { type: Boolean, default: false },
    // Tasks only.
    is_completed: { type: Boolean, default: false },
    // Arrangements only.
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
