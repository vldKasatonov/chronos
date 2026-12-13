const { Schema, model } = require("mongoose");

// One browser (service worker) of one user. The endpoint is unique per browser.
const PushSubscriptionSchema = new Schema({
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    keys: {
        p256dh: { type: String, required: true },
        auth: { type: String, required: true },
    },
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });

module.exports = model("PushSubscription", PushSubscriptionSchema);
