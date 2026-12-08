import { getEvents } from './calendar';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchVisibleEvents({ from, to, calendarIds }) {
    await delay();
    if (!Array.isArray(calendarIds) || calendarIds.length === 0) return [];
    const fromKey = from ? `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}` : '';
    const toKey = to ? `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, '0')}-${String(to.getDate()).padStart(2, '0')}` : '';
    const allowed = new Set(calendarIds);

    return getEvents().filter((event) => {
        if (!allowed.has(event.calendarId ?? 'main')) return false;
        const start = event.date;
        const end = event.endDate ?? event.date;
        return (!fromKey || end >= fromKey) && (!toKey || start <= toKey);
    });
}
