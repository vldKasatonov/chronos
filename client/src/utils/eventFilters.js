import { getEventCategory } from '../data/eventCategories';

export function filterVisibleEvents(events, { calendarIds, categoryVisibility }) {
    return events.filter((event) =>
        calendarIds.has(event.calendarId ?? 'main') &&
        categoryVisibility[getEventCategory(event)] !== false
    );
}

export function getEventAuthorIds(events, calendarIds) {
    return [...new Set(
        events
            .filter((event) => calendarIds.has(event.calendarId ?? 'main'))
            .map((event) => event.owner)
            .filter(Boolean)
    )];
}

export function searchEvents(events, query, filters) {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return [];

    return filterVisibleEvents(events, filters)
        .filter((event) =>
            event.title.toLocaleLowerCase().includes(normalizedQuery) ||
            event.description?.toLocaleLowerCase().includes(normalizedQuery)
        )
        .sort((first, second) =>
            first.date.localeCompare(second.date) || first.title.localeCompare(second.title)
        );
}
