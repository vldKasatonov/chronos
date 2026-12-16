import { LOCALE, toKey } from './date';

const longFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' });
const dayFormatter = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });
const dayYearFormatter = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });

const toDate = (key) => new Date(`${key}T00:00:00`);

export const getStartTime = (event) => event.start || (event.isAllDay ? '' : event.reminderTime) || '';

export const ALL_DAY_REMINDER_TIME = '08:00';

export const isSeveralDays = (event) => event.endDate > event.date;

export const isOverdue = (event, today = toKey(new Date())) =>
    event.category === 'task' && !event.completed && event.date < today;

export const formatShortPeriod = (event) => getShortPeriodParts(event).join(' ');

export function getShortPeriodParts(event) {
    if (event.reminderTime && !event.isAllDay) return [event.reminderTime];
    if (!isSeveralDays(event)) return [event.start ? `${event.start}–${event.end}` : 'All day'];
    return [
        `${dayFormatter.format(toDate(event.date))} ${event.start} –`,
        `${dayFormatter.format(toDate(event.endDate))} ${event.end}`,
    ];
}

export function formatLongPeriod(event) {
    const start = longFormatter.format(toDate(event.date));
    if (!event.start) return event.reminderTime && !event.isAllDay ? `${start}, ${event.reminderTime}` : start;
    if (!isSeveralDays(event)) return `${start}, ${event.start}–${event.end}`;
    const end = longFormatter.format(toDate(event.endDate));
    return `${start}, ${event.start} – ${end}, ${event.end}`;
}

export function formatDays(event) {
    const start = dayYearFormatter.format(toDate(event.date));
    return isSeveralDays(event) ? `${start} – ${dayYearFormatter.format(toDate(event.endDate))}` : start;
}
