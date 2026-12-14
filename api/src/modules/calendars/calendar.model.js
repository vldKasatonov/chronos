const { model, Schema } = require("mongoose");
const { ROLES, TYPES } = require("./calendar.constants");

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const memberSchema = new Schema(
    {
        user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
        role: { type: String, enum: Object.values(ROLES), default: ROLES.VIEWER },
        is_hidden: { type: Boolean, default: false }
    },
    { _id: false }
);

// Invitation for an email that has no verified account yet. It turns into a member after the email is verified.
const pendingInviteSchema = new Schema(
    {
        email: { type: String, required: true, lowercase: true },
        role: { type: String, enum: [ROLES.EDITOR, ROLES.VIEWER], default: ROLES.VIEWER },
        invited_by: { type: Schema.Types.ObjectId, ref: "User", required: true },
        created_at: { type: Date, default: Date.now }
    },
    { _id: false }
);

const calendarSchema = new Schema({
    name: { type: String, required: true },
    type: { type: String, enum: Object.values(TYPES), default: TYPES.REGULAR },
    description: { type: String, default: "" },
    color: { type: String, default: "#3366ff", match: [HEX_COLOR_REGEX, "Invalid color format."] },
    members: { type: [memberSchema], default: [] },
    pending_invites: { type: [pendingInviteSchema], default: [] }
}, { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } });

calendarSchema.index({ "members.user_id": 1 });
calendarSchema.index({ "pending_invites.email": 1 });

module.exports = model("Calendar", calendarSchema);
