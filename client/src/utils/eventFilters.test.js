import { describe, expect, it } from 'vitest';
import { filterVisibleEvents, getEventAuthorIds, searchEvents } from './eventFilters';

const events = [
    { id: 1, title: 'Planning', date: '2026-03-02', calendarId: 'main' },
    { id: 2, title: 'Dentist', date: '2026-03-01', calendarId: 'main', category: 'reminder', description: 'Annual checkup' },
    { id: 3, title: 'Planning review', date: '2026-03-03', calendarId: 'shared', category: 'task' },
];

describe('event filters', () => {
    it('gets distinct authors only from enabled calendars, regardless of the current date view', () => {
        const allEvents = [
            ...events,
            { id: 4, title: 'Older shared event', date: '2025-01-01', calendarId: 'shared', owner: 'guest-1' },
            { id: 5, title: 'Private event', date: '2026-03-02', calendarId: 'private', owner: 'private-1' },
        ];

        expect(getEventAuthorIds(allEvents, new Set(['main', 'shared'])))
            .toEqual(['guest-1']);
    });

    it('filters by visible calendar and category, treating missing category as meeting', () => {
        const visible = filterVisibleEvents(events, {
            calendarIds: new Set(['main', 'shared']),
            categoryVisibility: { meeting: false, reminder: true, task: true },
        });

        expect(visible.map((event) => event.id)).toEqual([2, 3]);
    });

    it('searches title and description, applies visibility filters, and sorts by date', () => {
        const results = searchEvents(events, 'checkup', {
            calendarIds: new Set(['main']),
            categoryVisibility: { meeting: true, reminder: true, task: true },
        });

        expect(results.map((event) => event.id)).toEqual([2]);
    });

    it('returns no results for a blank query', () => {
        expect(searchEvents(events, '   ', {
            calendarIds: new Set(['main', 'shared']),
            categoryVisibility: { meeting: true, reminder: true, task: true },
        })).toEqual([]);
    });
});
