import { LOCALE, addDays } from '../../utils/date';

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'long', day: 'numeric', year: 'numeric' });

// "2026-12-15" -> a local date; null when there is none.
export const fromKey = (key) => (key ? new Date(`${key}T00:00:00`) : null);

// "2026-12-15" -> "15 December 2026"
export const formatDateKey = (key) => (key ? dateFormatter.format(fromKey(key)) : '');

// Arrows move by a day, Page Up and Page Down by a month (January 31 -> February 28).
export function stepDate(date, key) {
    if (key === 'ArrowDown') return addDays(date, 1);
    if (key === 'ArrowUp') return addDays(date, -1);
    const month = date.getMonth() + (key === 'PageDown' ? 1 : -1);
    const lastDay = new Date(date.getFullYear(), month + 1, 0).getDate();
    return new Date(date.getFullYear(), month, Math.min(date.getDate(), lastDay));
}
