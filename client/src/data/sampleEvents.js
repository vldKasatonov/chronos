export const EVENT_COLORS = {
    blue: { bg: '#3A6FD8', fg: '#ffffff' },
    red: { bg: '#F3000E', fg: '#ffffff' },
    orange: { bg: '#F25016', fg: '#ffffff' },
    green: { bg: '#83B366', fg: '#ffffff' },
    purple: { bg: '#D3A4EA', fg: '#1f1f1f' },
    sand: { bg: '#EAD094', fg: '#1f1f1f' },
    ice: { bg: '#B2DCE2', fg: '#1f1f1f' },
    lime: { bg: '#D7EAAC', fg: '#1f1f1f' },
};

export const SAMPLE_EVENTS = [
    { id: 1, title: 'Plan 1', description: 'Prepare weekly study priorities', date: '2026-11-08', color: 'green' },
    { id: 2, title: 'Plan 2', date: '2026-11-08', color: 'purple' },
    { id: 3, title: 'Meeting 1', date: '2026-11-08', color: 'red' },
    { id: 4, title: 'Meeting 2', date: '2026-11-08', color: 'orange' },
    { id: 5, title: 'Plan 3', date: '2026-11-08', color: 'sand' },
    { id: 6, title: 'Example', date: '2026-11-09', color: 'ice' },
    { id: 7, title: 'Lecture', date: '2026-11-10', color: 'green', start: '10:00', end: '11:30' },
    { id: 8, title: 'Team sync', date: '2026-11-12', color: 'red', start: '14:00', end: '15:00' },
    { id: 9, title: 'Study group', date: '2026-11-13', color: 'purple', start: '09:00', end: '10:30' },
    { id: 10, title: 'Meeting 2', date: '2026-11-24', color: 'orange', start: '11:00', end: '12:00' },
    { id: 11, title: 'Plan 1', date: '2026-11-26', color: 'green', start: '15:00', end: '16:30' },
    { id: 12, title: 'Birthdays', date: '2026-11-27', color: 'purple' },
    { id: 13, title: 'Example', date: '2026-11-28', color: 'ice' },
    { id: 14, title: 'New Year', date: '2026-01-01', color: 'sand', calendarId: 'holidays' },
    { id: 15, title: "Women's Day", date: '2026-03-08', color: 'purple', calendarId: 'holidays' },
    { id: 16, title: 'Independence Day', date: '2026-08-24', color: 'blue', calendarId: 'holidays' },
    { id: 17, title: 'Christmas', date: '2026-12-25', color: 'red', calendarId: 'holidays' },
    { id: 18, title: 'Orthodox Easter', date: '2026-04-12', color: 'lime', calendarId: 'holidays' },
    { id: 19, title: 'Catholic Easter', date: '2026-04-05', color: 'purple', calendarId: 'holidays' },
    { id: 20, title: 'Project week', date: '2026-11-16', endDate: '2026-11-18', color: 'blue' },
    { id: 21, title: 'Overlapping call', date: '2026-12-01', start: '10:00', end: '11:30', color: 'orange' },
    { id: 22, title: 'Overlapping review', date: '2026-12-01', start: '10:30', end: '12:00', color: 'green' },
];

export function groupEventsByDate(events) {
    const map = new Map();

    for (const event of events) {
        const start = new Date(`${event.date}T00:00:00`);
        const end = new Date(`${(event.endDate ?? event.date)}T00:00:00`);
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
        list.sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''));
    }
    return map;
}
