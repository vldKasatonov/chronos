import { describe, expect, it } from 'vitest';
import { getDaySpan, layoutDayEvents } from './calendarLayout';
import { groupEventsByDate } from './groupEventsByDate';

const DAY = '2026-12-15';

describe('calendar overlap layout', () => {
    it('places overlapping events into separate columns', () => {
        const layout = layoutDayEvents([
            { id: 1, date: DAY, start: '10:00', end: '11:00' },
            { id: 2, date: DAY, start: '10:30', end: '12:00' },
        ], DAY);
        expect(layout.get(1)).toMatchObject({ column: 0, columnCount: 2 });
        expect(layout.get(2)).toMatchObject({ column: 1, columnCount: 2 });
    });

    it('reuses a column when an event ends', () => {
        const layout = layoutDayEvents([
            { id: 1, date: DAY, start: '09:00', end: '10:00' },
            { id: 2, date: DAY, start: '10:00', end: '11:00' },
        ], DAY);
        expect(layout.get(1).columnCount).toBe(1);
        expect(layout.get(2).columnCount).toBe(1);
    });
});

describe('reminders', () => {
    const reminder = { id: 1, date: DAY, endDate: DAY, start: '', end: '', reminderTime: '09:15' };

    it('places a reminder at its time, next to what happens then', () => {
        const layout = layoutDayEvents([reminder, { id: 2, date: DAY, start: '09:00', end: '10:00' }], DAY);
        expect(layout.get(1)).toMatchObject({ start: 555, end: 585, columnCount: 2 });
    });

    it('leaves events without a time to the whole day', () => {
        expect(layoutDayEvents([{ ...reminder, reminderTime: '' }], DAY).size).toBe(0);
    });

    it('sorts a day by time, the events of the whole day first', () => {
        const day = [{ id: 2, date: DAY, start: '10:00', end: '11:00' }, reminder, { id: 3, date: DAY, start: '' }];
        expect(groupEventsByDate(day).get(DAY).map(({ id }) => id)).toEqual([3, 1, 2]);
    });
});

describe('events past midnight', () => {
    const overnight = { id: 1, date: '2026-12-15', endDate: '2026-12-16', start: '22:30', end: '00:30' };

    it('splits an event between its days', () => {
        expect(getDaySpan(overnight, '2026-12-15')).toMatchObject({ start: 1350, end: 1440, endsAfter: true });
        expect(getDaySpan(overnight, '2026-12-16')).toMatchObject({ start: 0, end: 30, startsBefore: true });
        expect(getDaySpan({ ...overnight, endDate: '2026-12-17' }, '2026-12-16')).toMatchObject({ start: 0, end: 1440 });
    });

    it('keeps a short late event inside its day', () => {
        expect(getDaySpan({ date: DAY, start: '23:50', end: '23:55' }, DAY)).toMatchObject({ start: 1410, end: 1440 });
    });

    it('compares the part of the day, not the start time of the event', () => {
        const day = '2026-12-16';
        const layout = layoutDayEvents([
            overnight,
            { id: 2, date: day, start: '00:00', end: '01:00' },
            { id: 3, date: day, start: '22:30', end: '23:00' },
        ], day);
        expect(layout.get(1).columnCount).toBe(2);
        expect(layout.get(2).columnCount).toBe(2);
        expect(layout.get(3).columnCount).toBe(1);
    });

    it('does not list an event on the day that begins when it ends', () => {
        expect([...groupEventsByDate([{ ...overnight, end: '00:00' }]).keys()]).toEqual(['2026-12-15']);
        expect([...groupEventsByDate([overnight]).keys()]).toEqual(['2026-12-15', '2026-12-16']);
    });
});
