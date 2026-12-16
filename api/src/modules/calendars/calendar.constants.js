const ROLES = { OWNER: "owner", EDITOR: "editor", VIEWER: "viewer" };
// Higher number - more rights.
const ROLE_LEVEL = { viewer: 1, editor: 2, owner: 3 };
const TYPES = { MAIN: "main", REGULAR: "regular" };

// Virtual calendar: it is not stored in the DB, its events come from the holidays API.
const HOLIDAYS_CALENDAR_ID = "holidays";
// The default one; every user can choose his own. It is the green of the palette of the client.
const HOLIDAYS_COLOR = "#83b366";

module.exports = { ROLES, ROLE_LEVEL, TYPES, HOLIDAYS_CALENDAR_ID, HOLIDAYS_COLOR };
