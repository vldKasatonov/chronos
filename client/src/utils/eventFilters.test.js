import { describe, expect, it } from 'vitest';
import { eventFromApi } from '../api/mappers';
import { filterVisibleEvents } from './eventFilters';

const events = [
    { id: 1, title: 'Planning', date: '2026-03-02', calendarId: 'main-id' },
    { id: 2, title: 'Dentist', date: '2026-03-01', calendarId: 'main-id', category: 'reminder' },
    { id: 3, title: 'Planning review', date: '2026-03-03', calendarId: 'shared-id', category: 'task' },
    { id: 4, title: 'Invitation', date: '2026-03-04', calendarId: 'foreign-id', category: 'arrangement' },
];

const allCategories = { arrangement: true, reminder: true, task: true };

describe('event filters', () => {
    it('filters by visible calendar and category, treating missing category as arrangement', () => {
        const visible = filterVisibleEvents(events, {
            calendarIds: new Set(['main-id', 'shared-id']),
            categoryVisibility: { arrangement: false, reminder: true, task: true },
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

    it('hides holidays together with reminders', () => {
        const holiday = eventFromApi({
            id: 'holiday:UA:2026-12-25', calendar_id: 'holidays', title: 'Christmas', category: 'holiday',
            is_all_day: true, start_at: '2026-12-25T00:00:00.000Z', end_at: '2026-12-25T23:59:59.999Z',
        });
        const filter = (reminder) => filterVisibleEvents([holiday], {
            calendarIds: new Set(['holidays']),
            categoryVisibility: { ...allCategories, reminder },
        });

        expect(filter(true)).toHaveLength(1);
        expect(filter(false)).toEqual([]);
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
