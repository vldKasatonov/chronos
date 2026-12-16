import { describe, expect, it } from 'vitest';
import { formatDays, formatLongPeriod, formatShortPeriod, isOverdue } from './eventPeriod';

const arrangement = { date: '2026-12-16', endDate: '2026-12-16', start: '10:00', end: '11:00' };
const severalDays = { ...arrangement, endDate: '2026-12-18' };
const wholeDay = { ...arrangement, start: '', end: '' };

describe('isOverdue', () => {
    const task = { category: 'task', date: '2026-12-15', completed: false };

    it('is an open task from the day after its due date', () => {
        expect(isOverdue(task, '2026-12-14')).toBe(false);
        expect(isOverdue(task, '2026-12-15')).toBe(false);
        expect(isOverdue(task, '2026-12-16')).toBe(true);
    });

    it('is never a completed task or another category', () => {
        expect(isOverdue({ ...task, completed: true }, '2026-12-16')).toBe(false);
        expect(isOverdue({ ...task, category: 'reminder' }, '2026-12-16')).toBe(false);
    });
});

describe('event period', () => {
    it('shows only the time within one day', () => {
        expect(formatShortPeriod(arrangement)).toBe('10:00–11:00');
        expect(formatLongPeriod(arrangement)).toBe('16 December 2026, 10:00–11:00');
        expect(formatDays(arrangement)).toBe('16 Dec 2026');
    });

    it('shows both dates of an arrangement of several days', () => {
        expect(formatShortPeriod(severalDays)).toBe('16 Dec 10:00 – 18 Dec 11:00');
        expect(formatLongPeriod(severalDays)).toBe('16 December 2026, 10:00 – 18 December 2026, 11:00');
        expect(formatDays(severalDays)).toBe('16 Dec 2026 – 18 Dec 2026');
    });

    it('keeps both dates of an arrangement that goes through midnight', () => {
        expect(formatShortPeriod({ ...arrangement, start: '22:30', endDate: '2026-12-17', end: '00:30' }))
            .toBe('16 Dec 22:30 – 17 Dec 00:30');
    });

    it('shows the moment of a reminder and the whole day of a task', () => {
        expect(formatShortPeriod(wholeDay)).toBe('All day');
        expect(formatShortPeriod({ ...wholeDay, reminderTime: '09:15' })).toBe('09:15');
        expect(formatShortPeriod({ ...wholeDay, reminderTime: '08:00', isAllDay: true })).toBe('All day');
    });
});
