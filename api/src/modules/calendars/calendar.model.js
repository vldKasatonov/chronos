const { model, Schema } = require("mongoose");

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const memberSchema = new Schema(
    {
        user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
        role: { type: String, enum: ["owner", "editor", "viewer"], default: "viewer"},
        is_hidden: { type: Boolean, default: false }
    },
    { _id: false }
);

const calendarSchema = new Schema({
    name: { type: String, required: true },
    type: { type: String, enum: ["main", "regular"], default: "regular" },
    description: { type: String, default: "" },
    color: { type: String, default: "#3366ff", match: [HEX_COLOR_REGEX, "Invalid color format."] },
    members: { type: [memberSchema], default: [] }
});

calendarSchema.index({ "members.user_id": 1 });

module.exports = model("Calendar", calendarSchema);