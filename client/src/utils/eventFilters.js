export function filterVisibleEvents(events, { calendarIds, knownCalendarIds, categoryVisibility }) {
    return events.filter((event) => {
        const calendarVisible = calendarIds.has(event.calendarId) ||
            Boolean(knownCalendarIds && !knownCalendarIds.has(event.calendarId));
        return calendarVisible && categoryVisibility[event.category] !== false;
    });
}
