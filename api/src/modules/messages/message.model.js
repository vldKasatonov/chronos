const { Schema, model } = require("mongoose");

const MessageSchema = new Schema({
    event_id: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    author_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 1000 },
}, { timestamps: { createdAt: "created_at", updatedAt: false } });

MessageSchema.index({ event_id: 1, _id: -1 });

module.exports = model("Message", MessageSchema);
