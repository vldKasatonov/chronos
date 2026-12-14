import { getEventCategory } from '../data/eventCategories';

// An event from a calendar the user doesn't have (an invitation) comes with the main calendar,
// so the server has already decided whether to show it.
export function filterVisibleEvents(events, { calendarIds, knownCalendarIds, categoryVisibility }) {
    return events.filter((event) => {
        const calendarVisible = calendarIds.has(event.calendarId) ||
            Boolean(knownCalendarIds && !knownCalendarIds.has(event.calendarId));
        return calendarVisible && categoryVisibility[getEventCategory(event)] !== false;
    });
}
