const DAY_MINUTES = 24 * 60;
const MAX_OVERNIGHT_MINUTES = 12 * 60;
const pad = (value) => String(value).padStart(2, '0');

export const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

export function toTime(minutes) {
    const inDay = minutes % DAY_MINUTES;
    return `${pad(Math.floor(inDay / 60))}:${pad(inDay % 60)}`;
}

export const getDuration = (start, end) => (toMinutes(end) - toMinutes(start) + DAY_MINUTES) % DAY_MINUTES;

export function isEndAllowed(start, end) {
    if (!start || !end) return true;
    return end > start || (end < start && getDuration(start, end) <= MAX_OVERNIGHT_MINUTES);
}

export function getEndOptions(start) {
    if (!start) return TIME_OPTIONS;
    const first = toMinutes(start) + 1;
    return TIME_OPTIONS
        .map((_, index) => TIME_OPTIONS[(first + index) % TIME_OPTIONS.length])
        .filter((time) => isEndAllowed(start, time));
}

export const TIME_OPTIONS = Array.from({ length: DAY_MINUTES }, (_, index) => toTime(index));

export const MINUTES = TIME_OPTIONS.slice(0, 60).map((time) => time.slice(3));

export function pickHour(options, hour, minute) {
    const distance = (time) => Math.abs(Number(time.slice(3)) - Number(minute));
    return options
        .filter((time) => time.startsWith(hour))
        .reduce((best, time) => (distance(time) < distance(best) ? time : best));
}

const DEFAULT_TIME = '09:00';

export function getTimeIndex(time, options = TIME_OPTIONS) {
    const index = getDuration(options[0], time || DEFAULT_TIME);
    return index < options.length ? index : 0;
}
