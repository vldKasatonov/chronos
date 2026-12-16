import { LOCALE, addDays } from '../../utils/date';

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'long', day: 'numeric', year: 'numeric' });

export const fromKey = (key) => (key ? new Date(`${key}T00:00:00`) : null);

export const formatDateKey = (key) => (key ? dateFormatter.format(fromKey(key)) : '');

export function stepDate(date, key) {
    if (key === 'ArrowDown') return addDays(date, 1);
    if (key === 'ArrowUp') return addDays(date, -1);
    const month = date.getMonth() + (key === 'PageDown' ? 1 : -1);
    const lastDay = new Date(date.getFullYear(), month + 1, 0).getDate();
    return new Date(date.getFullYear(), month, Math.min(date.getDate(), lastDay));
}
