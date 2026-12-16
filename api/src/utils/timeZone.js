const LOCALE = "en-GB";
const DAY_FORMAT = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
const TIME_FORMAT = { hour: "2-digit", minute: "2-digit", timeZoneName: "shortOffset" };

const isTimeZone = value => {
    try {
        new Intl.DateTimeFormat(LOCALE, { timeZone: value });
        return true;
    } catch {
        return false;
    }
};

// "Wednesday 16 December 2026, 17:00 UTC+2", or only the day when withTime is false.
// Without a known time zone it is UTC; the offset is always written, so the time can't be misread.
const formatMoment = (date, timeZone, withTime = true) => {
    const zone = timeZone || "UTC";
    const day = date.toLocaleDateString(LOCALE, { ...DAY_FORMAT, timeZone: zone });
    if (!withTime) return day;
    // Intl writes the offset only as "GMT+2".
    const time = date.toLocaleTimeString(LOCALE, { ...TIME_FORMAT, timeZone: zone }).replace("GMT", "UTC");
    return `${day}, ${time}`;
};

module.exports = { isTimeZone, formatMoment };
