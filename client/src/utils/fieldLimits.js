// The same limits as the API schemas (api/src/modules/*/*.schemas.js): longer text is cut in the field.
export const FIELD_LIMITS = {
    eventTitle: 100,
    eventDescription: 2000,
    // Links to calls (Teams) are long.
    eventLocation: 1000,
    calendarName: 32,
    calendarDescription: 128,
};
