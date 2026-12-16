import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import TimeInput from './TimeInput';
import { TIME_OPTIONS, getEndOptions, getTimeIndex, isEndAllowed, pickHour } from './timeInputUtils';

describe('getTimeIndex', () => {
    it('finds any minute, and the morning when there is no time', () => {
        expect(['00:00', '14:07', '23:59', ''].map((time) => TIME_OPTIONS[getTimeIndex(time)]))
            .toEqual(['00:00', '14:07', '23:59', '09:00']);
    });
});

describe('end of an arrangement', () => {
    it('offers only later times, with the night for a late start', () => {
        const day = getEndOptions('09:00');
        expect([day[0], day.at(-1)]).toEqual(['09:01', '23:59']);
        const night = getEndOptions('22:30');
        expect([night[0], night.at(-1)]).toEqual(['22:31', '10:30']);
        expect(getEndOptions('23:59')[0]).toBe('00:00');
        expect(getEndOptions('')).toBe(TIME_OPTIONS);
    });

    it('refuses the same time and the time before the start', () => {
        expect(['14:00', '13:45', '10:00'].map((end) => isEndAllowed('14:00', end))).toEqual([false, false, false]);
        expect(['14:05', '23:59', '00:30'].map((end) => isEndAllowed('14:00', end))).toEqual([true, true, true]);
    });

    it('finds the time in the list of end times', () => {
        const options = getEndOptions('22:30');
        expect(options[getTimeIndex('00:37', options)]).toBe('00:37');
        expect(options[getTimeIndex('15:00', options)]).toBe('22:31');
    });
});

describe('pickHour', () => {
    it('keeps the minutes when it can and takes the nearest ones otherwise', () => {
        const options = getEndOptions('22:30');
        expect(pickHour(options, '23', '15')).toBe('23:15');
        expect(pickHour(options, '22', '00')).toBe('22:31');
        expect(pickHour(options, '10', '50')).toBe('10:30');
    });
});

describe('TimeInput', () => {
    it('renders a labelled closed combobox with its error', () => {
        const markup = renderToStaticMarkup(
            <TimeInput label="Start time" value="14:00" error="Select a start time" onChange={() => {}} />
        );
        expect(markup).toContain('Start time');
        expect(markup).toContain('value="14:00"');
        expect(markup).toContain('readOnly=""');
        expect(markup).toContain('aria-expanded="false"');
        expect(markup).toContain('aria-invalid="true"');
        expect(markup).toContain('Select a start time');
        expect(markup).not.toContain('role="listbox"');
    });
});
