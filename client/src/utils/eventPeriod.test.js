import { describe, expect, it } from 'vitest';
import { formatDays, formatLongPeriod, formatShortPeriod } from './eventPeriod';

const meeting = { date: '2026-12-16', endDate: '2026-12-16', start: '10:00', end: '11:00' };
const severalDays = { ...meeting, endDate: '2026-12-18' };
const wholeDays = { ...severalDays, start: '', end: '' };

describe('event period', () => {
    it('shows only the time within one day', () => {
        expect(formatShortPeriod(meeting)).toBe('10:00–11:00');
        expect(formatLongPeriod(meeting)).toBe('16 December 2026, 10:00–11:00');
        expect(formatDays(meeting)).toBe('16 Dec 2026');
    });

    it('shows both dates of a meeting of several days', () => {
        expect(formatShortPeriod(severalDays)).toBe('16 Dec 10:00 – 18 Dec 11:00');
        expect(formatLongPeriod(severalDays)).toBe('16 December 2026, 10:00 – 18 December 2026, 11:00');
        expect(formatDays(severalDays)).toBe('16 Dec 2026 – 18 Dec 2026');
    });

    it('keeps both dates of a meeting that goes through midnight', () => {
        expect(formatShortPeriod({ ...meeting, start: '22:30', endDate: '2026-12-17', end: '00:30' }))
            .toBe('16 Dec 22:30 – 17 Dec 00:30');
    });

    it('works without times', () => {
        expect(formatShortPeriod(wholeDays)).toBe('16 Dec – 18 Dec');
        expect(formatLongPeriod(wholeDays)).toBe('16 December 2026 – 18 December 2026');
        expect(formatShortPeriod({ date: '2026-12-16', start: '' })).toBe('All day');
        expect(formatShortPeriod({ ...wholeDays, endDate: '2026-12-16', reminderTime: '09:15' })).toBe('09:15');
    });
});
