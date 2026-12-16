import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MiniCalendar from './MiniCalendar';

const render = (date) => renderToStaticMarkup(<MiniCalendar date={date} />);

// Rows of { label, number, classes }, read from the markup as the user sees it.
const readRows = (markup) => [...markup.split('<tbody>')[1].matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/class="([^"]*)" aria-label="([^"]*)".*?>(\d+)<\/button>/g)]
        .map(([, classes, label, number]) => ({ classes, label, number: Number(number) })));

describe('MiniCalendar', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('shows every month of two years, one of them leap, when it becomes the current one', () => {
        for (let year = 2027; year <= 2028; year += 1) {
            for (let month = 0; month < 12; month += 1) {
                const today = new Date(year, month, 15, 12);
                vi.setSystemTime(today);
                const markup = render();
                const rows = readRows(markup);
                const days = rows.flat();
                const inside = days.filter(({ classes }) => !classes.includes('is-outside'));
                const dayCount = new Date(year, month + 1, 0).getDate();
                const name = `${today.toLocaleString('en-US', { month: 'long' })} ${year}`;

                expect(markup).toContain(`>${name}</caption>`);
                expect(inside.map(({ number }) => number), name)
                    .toEqual(Array.from({ length: dayCount }, (_, index) => index + 1));
                for (const row of rows) {
                    expect(row, name).toHaveLength(7);
                    expect(row[0].label, name).toMatch(/^Monday/);
                    expect(row[6].label, name).toMatch(/^Sunday/);
                }
                expect(days.filter(({ classes }) => classes.includes('is-today')).map(({ number }) => number), name)
                    .toEqual([15]);
            }
        }
    });

    it('handles a leap February, a four-week and a six-week month', () => {
        vi.setSystemTime(new Date(2026, 11, 15));
        expect(readRows(render(new Date(2028, 1, 1))).flat().some(({ label }) => label === 'Tuesday, 29 February 2028')).toBe(true);
        expect(readRows(render(new Date(2027, 1, 1)))).toHaveLength(4);
        expect(readRows(render(new Date(2027, 7, 1)))).toHaveLength(6);
    });

    it('follows the opened date and keeps today marked only in its own month', () => {
        vi.setSystemTime(new Date(2026, 11, 15));
        const markup = render(new Date(2027, 2, 10));
        expect(markup).toContain('>March 2027</caption>');
        expect(markup).not.toContain('is-today');
        expect(markup.match(/is-selected/g)).toHaveLength(1);
        expect(markup).toContain('aria-label="Wednesday, 10 March 2027" aria-pressed="true"');
    });

    it('fills the days of events but not the opened one', () => {
        vi.setSystemTime(new Date(2026, 11, 15));
        const events = ['2026-12-15', '2026-12-17', '2026-12-18'].map((date) => ({ date, color: 'green', category: 'task' }));
        const markup = renderToStaticMarkup(<MiniCalendar date={new Date(2026, 11, 18)} events={events} />);
        expect(markup.match(/has-events/g)).toHaveLength(3);
        expect(markup.match(/style="background/g)).toHaveLength(2);
        expect(markup).toContain('17 December 2026, 1 event(s)');
    });
});
