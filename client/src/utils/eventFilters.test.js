import { describe, expect, it } from 'vitest';
import { filterVisibleEvents } from './eventFilters';

const events = [
    { id: 1, title: 'Planning', date: '2026-03-02', calendarId: 'main-id' },
    { id: 2, title: 'Dentist', date: '2026-03-01', calendarId: 'main-id', category: 'reminder' },
    { id: 3, title: 'Planning review', date: '2026-03-03', calendarId: 'shared-id', category: 'task' },
    { id: 4, title: 'Invitation', date: '2026-03-04', calendarId: 'foreign-id', category: 'meeting' },
];

const allCategories = { meeting: true, reminder: true, task: true };

describe('event filters', () => {
    it('filters by visible calendar and category, treating missing category as meeting', () => {
        const visible = filterVisibleEvents(events, {
            calendarIds: new Set(['main-id', 'shared-id']),
            categoryVisibility: { meeting: false, reminder: true, task: true },
        });

        expect(visible.map((event) => event.id)).toEqual([2, 3]);
    });

    it('hides events of unchecked calendars', () => {
        const visible = filterVisibleEvents(events, {
            calendarIds: new Set(['main-id']),
            knownCalendarIds: new Set(['main-id', 'shared-id']),
            categoryVisibility: allCategories,
        });

        expect(visible.map((event) => event.id)).toEqual([1, 2, 4]);
    });

    it('keeps invitations from calendars the user is not a member of', () => {
        const visible = filterVisibleEvents(events, {
            calendarIds: new Set(),
            knownCalendarIds: new Set(['main-id', 'shared-id']),
            categoryVisibility: allCategories,
        });

        expect(visible.map((event) => event.id)).toEqual([4]);
    });
});
