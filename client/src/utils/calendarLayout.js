const toMinutes = (time) => {
    if (!time) return null;
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

export function layoutOverlappingEvents(events) {
    const timed = events
        .filter((event) => event.start)
        .map((event) => {
            const start = toMinutes(event.start);
            const end = Math.max(toMinutes(event.end) ?? start + 30, start + 30);
            return { event, start, end };
        })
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
            result.set(item.event.id, {
                column: item.column,
                columnCount,
            });
        }
    }

    return result;
}
