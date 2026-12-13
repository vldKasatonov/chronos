const ROLES = { OWNER: "owner", EDITOR: "editor", VIEWER: "viewer" };
// Higher number - more rights.
const ROLE_LEVEL = { viewer: 1, editor: 2, owner: 3 };
const TYPES = { MAIN: "main", REGULAR: "regular" };

// Virtual calendar: it is not stored in the DB, its events come from the holidays API.
const HOLIDAYS_CALENDAR_ID = "holidays";
const HOLIDAYS_COLOR = "#0b8043";

module.exports = { ROLES, ROLE_LEVEL, TYPES, HOLIDAYS_CALENDAR_ID, HOLIDAYS_COLOR };
