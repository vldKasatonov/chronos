import { LOCALE, toKey } from './date';

const longFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' });
const dayFormatter = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });
const dayYearFormatter = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });

const toDate = (key) => new Date(`${key}T00:00:00`);

// When the event stands in the day: the start of an arrangement or the moment of a reminder.
// Empty for tasks, holidays and reminders of the whole day: their reminderTime is only when to notify.
export const getStartTime = (event) => event.start || (event.isAllDay ? '' : event.reminderTime) || '';

// When a reminder of the whole day notifies.
export const ALL_DAY_REMINDER_TIME = '08:00';

// An arrangement that goes on after midnight: the end needs its own date.
export const isSeveralDays = (event) => event.endDate > event.date;

// A task that is not done although its day is over. On the due date itself there is still time.
export const isOverdue = (event, today = toKey(new Date())) =>
    event.category === 'task' && !event.completed && event.date < today;

// For little space: "10:00–11:00", "16 Dec 10:00 – 17 Dec 11:00", "09:15" or "All day".
export const formatShortPeriod = (event) => getShortPeriodParts(event).join(' ');

// The same text in the parts that should stay on one line.
export function getShortPeriodParts(event) {
    if (event.reminderTime && !event.isAllDay) return [event.reminderTime];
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
