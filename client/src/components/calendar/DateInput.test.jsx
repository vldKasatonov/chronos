import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { toKey } from '../../utils/date';
import DateInput from './DateInput';
import { stepDate } from './dateInputUtils';

describe('stepDate', () => {
    it('moves by days and months without skipping a short month', () => {
        const step = (key, date) => toKey(stepDate(date, key));
        expect(step('ArrowDown', new Date(2026, 11, 31))).toBe('2027-01-01');
        expect(step('ArrowUp', new Date(2026, 11, 1))).toBe('2026-11-30');
        expect(step('PageDown', new Date(2027, 0, 31))).toBe('2027-02-28');
        expect(step('PageUp', new Date(2027, 0, 15))).toBe('2026-12-15');
    });
});

describe('DateInput', () => {
    it('renders a labelled closed field with a readable date and its error', () => {
        const markup = renderToStaticMarkup(
            <DateInput label="Start date" value="2026-12-15" error="Select a date" onChange={() => {}} />
        );
        expect(markup).toContain('Start date');
        expect(markup).toContain('value="15 December 2026"');
        expect(markup).toContain('readOnly=""');
        expect(markup).toContain('aria-expanded="false"');
        expect(markup).toContain('Select a date');
        expect(markup).not.toContain('mini-calendar');
    });
});
