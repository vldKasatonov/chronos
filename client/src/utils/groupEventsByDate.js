import { getStartTime } from './eventPeriod';

// Events by local day (yyyy-mm-dd); an event of several days is listed on each of them.
// One that ends exactly at midnight takes no time of the day that begins then.
export function groupEventsByDate(events) {
    const map = new Map();

    for (const event of events) {
        const start = new Date(`${event.date}T00:00:00`);
        const end = new Date(`${(event.endDate ?? event.date)}T00:00:00`);
        if (event.start && event.end === '00:00' && end > start) end.setDate(end.getDate() - 1);
        for (let day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
            const key = [
                day.getFullYear(),
                String(day.getMonth() + 1).padStart(2, '0'),
                String(day.getDate()).padStart(2, '0'),
            ].join('-');
            const list = map.get(key);
            if (list) list.push(event);
            else map.set(key, [event]);
        }
    }
    for (const list of map.values()) {
        list.sort((a, b) => getStartTime(a).localeCompare(getStartTime(b)));
    }
    return map;
}
