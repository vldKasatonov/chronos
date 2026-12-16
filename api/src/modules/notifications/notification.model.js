const { Schema, model } = require("mongoose");
const { NOTIFICATION_TYPES } = require("./notification.constants");

const notificationSchema = new Schema({
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: Object.values(NOTIFICATION_TYPES), required: true },
    sender_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
    calendar_id: { type: Schema.Types.ObjectId, ref: "Calendar", required: true },
    calendar_name: { type: String, default: null },
    role: { type: String, default: null },
    event_id: { type: Schema.Types.ObjectId, ref: "Event", default: null },
    previous_time: {
        type: new Schema({ start_at: Date, end_at: Date, is_all_day: Boolean }, { _id: false }),
        default: null,
    },
    is_read: { type: Boolean, default: false },
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });

notificationSchema.index({ user_id: 1, created_at: -1 });
notificationSchema.index({ calendar_id: 1 });
notificationSchema.index({ event_id: 1 });

module.exports = model("Notification", notificationSchema);
