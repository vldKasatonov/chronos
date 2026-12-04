import { describe, expect, it } from 'vitest';
import { addDays, getDaysLeft, getISOWeekNumber, getMonthMatrix, getMonthWeeks, isSameDay } from './date';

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

    it('calculates ISO week numbers', () => {
        expect(getISOWeekNumber(new Date(2021, 0, 1))).toBe(53);
        expect(getISOWeekNumber(new Date(2021, 0, 4))).toBe(1);
    });

    it('calculates calendar days left without DST drift', () => {
        expect(getDaysLeft(new Date(2026, 2, 28), new Date(2026, 2, 31))).toBe(3);
        expect(getDaysLeft(new Date(2026, 9, 24), new Date(2026, 9, 25))).toBe(1);
    });
});
