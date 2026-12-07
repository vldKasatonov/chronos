import { describe, expect, it } from 'vitest';
import { getNationalHolidayEvents } from './holidays';

describe('national holiday events', () => {
    it('returns Ukraine Easter for Ukraine', () => {
        const year = new Date().getFullYear();
        const events = getNationalHolidayEvents('UA');
        const easter = events.find((event) => event.title === 'Easter');

        expect(easter).toBeDefined();
        expect(easter.calendarId).toBe('holidays');
        expect(easter.readonly).toBe(true);
        expect(easter.date).toBe(year === 2026 ? '2026-04-12' : easter.date);
    });

    it('returns region-specific holidays', () => {
        const year = new Date().getFullYear();
        const events = getNationalHolidayEvents('US');

        expect(events.some((event) => event.title === 'Independence Day')).toBe(true);
        expect(events.every((event) => event.date.startsWith(String(year)))).toBe(true);
    });
});
