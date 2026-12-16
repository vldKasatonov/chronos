import { describe, expect, it } from 'vitest';
import { addDays, getDaysLeft, getISOWeekNumber, getLoadedRange, getMonthMatrix, getMonthWeeks, getNextHalfHour, isSameDay, toKey } from './date';

describe('date utilities', () => {
    it('builds a complete month matrix', () => {
        const matrix = getMonthMatrix(new Date(2024, 1, 1));
        expect(matrix).toHaveLength(6);
        expect(matrix.flat()).toHaveLength(42);
    });

    it('handles leap years and month boundaries', () => {
        expect(addDays(new Date(2024, 1, 28), 1)).toEqual(new Date(2024, 1, 29));
        expect(getMonthWeeks(new Date(2024, 1, 1)).flat().some((day) => day.getDate() === 29)).toBe(true);
        expect(isSameDay(new Date(2023, 11, 31), new Date(2023, 11, 31))).toBe(true);
    });

    it('starts a new event at the next half hour', () => {
        const today = new Date(2026, 11, 15);
        const next = (hours, minutes, day = today) => getNextHalfHour(day, new Date(2026, 11, 15, hours, minutes));

        expect(next(22, 3)).toEqual(new Date(2026, 11, 15, 22, 30));
        expect(next(22, 30)).toEqual(new Date(2026, 11, 15, 23, 0));
        expect(next(22, 41)).toEqual(new Date(2026, 11, 15, 23, 0));
        expect(next(23, 45)).toEqual(new Date(2026, 11, 16, 0, 0));
        expect(next(22, 3, new Date(2026, 11, 24))).toEqual(new Date(2026, 11, 24, 22, 30));
        expect(next(23, 45, new Date(2026, 11, 24))).toEqual(new Date(2026, 11, 24, 0, 0));
    });

    it('calculates ISO week numbers', () => {
        expect(getISOWeekNumber(new Date(2021, 0, 1))).toBe(53);
        expect(getISOWeekNumber(new Date(2021, 0, 4))).toBe(1);
    });

    it('calculates calendar days left without DST drift', () => {
        expect(getDaysLeft(new Date(2026, 2, 28), new Date(2026, 2, 31))).toBe(3);
        expect(getDaysLeft(new Date(2026, 9, 24), new Date(2026, 9, 25))).toBe(1);
    });
});

describe('loaded range', () => {
    const keys = (view, date) => Object.values(getLoadedRange(view, date)).map(toKey);

    it('always covers the month of the small calendar', () => {
        expect(keys('week', new Date(2026, 11, 16))).toEqual(['2026-11-30', '2027-01-03']);
        expect(keys('month', new Date(2026, 11, 16))).toEqual(['2026-11-30', '2027-01-03']);
        expect(keys('year', new Date(2026, 11, 16))).toEqual(['2026-01-01', '2027-01-03']);
        expect(keys('year', new Date(2027, 5, 1))).toEqual(['2027-01-01', '2027-12-31']);
    });
});
