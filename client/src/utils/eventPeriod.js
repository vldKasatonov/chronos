import { LOCALE } from './date';

const longFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' });
const dayFormatter = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });
const dayYearFormatter = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });

const toDate = (key) => new Date(`${key}T00:00:00`);

// When the event stands in the day: the start of an arrangement or the moment of a reminder.
// Empty for tasks and holidays, which belong to the whole day.
export const getStartTime = (event) => event.start || event.reminderTime || '';

// An arrangement that goes on after midnight: the end needs its own date.
export const isSeveralDays = (event) => event.endDate > event.date;

// For little space: "10:00–11:00", "16 Dec 10:00 – 17 Dec 11:00", "09:15" or "All day".
export const formatShortPeriod = (event) => getShortPeriodParts(event).join(' ');

// The same text in the parts that should stay on one line.
export function getShortPeriodParts(event) {
    if (event.reminderTime) return [event.reminderTime];
    if (!isSeveralDays(event)) return [event.start ? `${event.start}–${event.end}` : 'All day'];
    return [
        `${dayFormatter.format(toDate(event.date))} ${event.start} –`,
        `${dayFormatter.format(toDate(event.endDate))} ${event.end}`,
    ];
}

// For arrangements: "16 December 2026, 10:00–11:00" or "16 December 2026, 10:00 – 17 December 2026, 11:00".
export function formatLongPeriod(event) {
    const start = longFormatter.format(toDate(event.date));
    if (!isSeveralDays(event)) return `${start}, ${event.start}–${event.end}`;
    const end = longFormatter.format(toDate(event.endDate));
    return `${start}, ${event.start} – ${end}, ${event.end}`;
}

// Only the days: "16 Dec 2026" or "16 Dec 2026 – 17 Dec 2026".
export function formatDays(event) {
    const start = dayYearFormatter.format(toDate(event.date));
    return isSeveralDays(event) ? `${start} – ${dayYearFormatter.format(toDate(event.endDate))}` : start;
}
