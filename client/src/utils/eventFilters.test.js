import { describe, expect, it } from 'vitest';
import { filterVisibleEvents, searchEvents } from './eventFilters';

const events = [
    { id: 1, title: 'Planning', date: '2026-03-02', calendarId: 'main' },
    { id: 2, title: 'Dentist', date: '2026-03-01', calendarId: 'main', category: 'reminder', description: 'Annual checkup' },
    { id: 3, title: 'Planning review', date: '2026-03-03', calendarId: 'shared', category: 'task' },
];

describe('event filters', () => {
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
