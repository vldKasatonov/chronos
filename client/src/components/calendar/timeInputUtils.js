const DAY_MINUTES = 24 * 60;
// An arrangement may go past midnight (22:30 - 00:30), but not longer than this.
const MAX_OVERNIGHT_MINUTES = 12 * 60;
const pad = (value) => String(value).padStart(2, '0');

export const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

// Minutes from midnight -> "HH:mm"; past midnight the clock starts again.
export function toTime(minutes) {
    const inDay = minutes % DAY_MINUTES;
    return `${pad(Math.floor(inDay / 60))}:${pad(inDay % 60)}`;
}

// Minutes from the start to the next moment with the end time; 0 when they are the same.
export const getDuration = (start, end) => (toMinutes(end) - toMinutes(start) + DAY_MINUTES) % DAY_MINUTES;

// Can an arrangement that starts then end at this time? Later on the same day always, after midnight within the limit.
export function isEndAllowed(start, end) {
    if (!start || !end) return true;
    return end > start || (end < start && getDuration(start, end) <= MAX_OVERNIGHT_MINUTES);
}

// The end times to choose from, starting right after the start.
export function getEndOptions(start) {
    if (!start) return TIME_OPTIONS;
    const first = toMinutes(start) + 1;
    return TIME_OPTIONS
        .map((_, index) => TIME_OPTIONS[(first + index) % TIME_OPTIONS.length])
        .filter((time) => isEndAllowed(start, time));
}

// Every minute of the day: "00:00", "00:01" ... "23:59"
export const TIME_OPTIONS = Array.from({ length: DAY_MINUTES }, (_, index) => toTime(index));

// "00", "01" ... "59"
export const MINUTES = TIME_OPTIONS.slice(0, 60).map((time) => time.slice(3));

// The time in this hour with the same minutes, or with the nearest ones that can be picked.
export function pickHour(options, hour, minute) {
    const distance = (time) => Math.abs(Number(time.slice(3)) - Number(minute));
    return options
        .filter((time) => time.startsWith(hour))
        .reduce((best, time) => (distance(time) < distance(best) ? time : best));
}

// Where the list opens while no time is chosen.
const DEFAULT_TIME = '09:00';

// The place of the time among the options, which follow each other minute by minute.
export function getTimeIndex(time, options = TIME_OPTIONS) {
    const index = getDuration(options[0], time || DEFAULT_TIME);
    return index < options.length ? index : 0;
}
