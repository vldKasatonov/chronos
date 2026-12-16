import { getStartTime } from './eventPeriod';

const toMinutes = (time) => {
    if (!time) return null;
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

const DAY_MINUTES = 24 * 60;
// Shorter events and reminders, which have no length, are drawn as half an hour to have room for the title.
const MIN_MINUTES = 30;

// The part of a timed event inside one day (yyyy-mm-dd), in minutes from its midnight.
// An event of several days goes on to the end of the day and continues from the start of the next one.
export function getDaySpan(event, day) {
    const startsBefore = event.date !== day;
    const endsAfter = (event.endDate ?? event.date) !== day;
    const start = startsBefore ? 0 : toMinutes(getStartTime(event));
    const end = endsAfter ? DAY_MINUTES : toMinutes(event.end) ?? start;
    const top = Math.min(start, DAY_MINUTES - MIN_MINUTES);
    return { start: top, end: Math.max(end, top + MIN_MINUTES), startsBefore, endsAfter };
}

// Places the timed events of one day: their part of that day and the column among overlapping ones.
export function layoutDayEvents(events, day) {
    const timed = events
        .filter(getStartTime)
        .map((event) => ({ event, ...getDaySpan(event, day) }))
        .sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));

    const groups = [];
    let current = null;
    let currentEnd = -1;

    for (const item of timed) {
        if (!current || item.start >= currentEnd) {
            if (current) groups.push(current);
            current = [item];
            currentEnd = item.end;
        } else {
            current.push(item);
            currentEnd = Math.max(currentEnd, item.end);
        }
    }
    if (current) groups.push(current);

    const result = new Map();
    for (const group of groups) {
        const columnEnds = [];
        const placed = [];

        for (const item of group) {
            let column = columnEnds.findIndex((end) => end <= item.start);
            if (column === -1) column = columnEnds.length;
            columnEnds[column] = item.end;
            placed.push({ ...item, column });
        }

        const columnCount = Math.max(1, columnEnds.length);
        for (const item of placed) {
            const { event, ...position } = item;
            result.set(event.id, { ...position, columnCount });
        }
    }

    return result;
}
