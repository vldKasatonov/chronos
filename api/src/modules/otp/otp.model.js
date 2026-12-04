const { Schema, model } = require("mongoose");

const OtpSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    purpose: { type: String, enum: ["email_verification", "password_reset"], required: true },
    code_hash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    created_at: { type: Date, required: true },
    expires_at: { type: Date, required: true, index: { expires: 0 } },
});

OtpSchema.index({ user: 1, purpose: 1 }, { unique: true });

module.exports = model("Otp", OtpSchema);
