import { describe, expect, it } from 'vitest';
import { layoutOverlappingEvents } from './calendarLayout';

describe('calendar overlap layout', () => {
    it('places overlapping events into separate columns', () => {
        const layout = layoutOverlappingEvents([
            { id: 1, start: '10:00', end: '11:00' },
            { id: 2, start: '10:30', end: '12:00' },
        ]);
        expect(layout.get(1)).toEqual({ column: 0, columnCount: 2 });
        expect(layout.get(2)).toEqual({ column: 1, columnCount: 2 });
    });

    it('reuses a column when an event ends', () => {
        const layout = layoutOverlappingEvents([
            { id: 1, start: '09:00', end: '10:00' },
            { id: 2, start: '10:00', end: '11:00' },
        ]);
        expect(layout.get(1).columnCount).toBe(1);
        expect(layout.get(2).columnCount).toBe(1);
    });
});
