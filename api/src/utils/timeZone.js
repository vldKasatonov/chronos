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

const formatMoment = (date, timeZone, withTime = true) => {
    const zone = timeZone || "UTC";
    const day = date.toLocaleDateString(LOCALE, { ...DAY_FORMAT, timeZone: zone });
    if (!withTime) return day;
    const time = date.toLocaleTimeString(LOCALE, { ...TIME_FORMAT, timeZone: zone }).replace("GMT", "UTC");
    return `${day}, ${time}`;
};

module.exports = { isTimeZone, formatMoment };
