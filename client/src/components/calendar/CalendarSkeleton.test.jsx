import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CalendarSkeleton from './CalendarSkeleton';

const render = (view) => renderToStaticMarkup(<CalendarSkeleton view={view} date={new Date(2026, 11, 15)} />);

describe('CalendarSkeleton', () => {
    it.each(['week', 'month', 'year'])('has the layout of the %s view only', (view) => {
        const markup = render(view);
        for (const name of ['week', 'month', 'year']) {
            expect(markup.includes(`class="${name}-view"`)).toBe(name === view);
        }
    });

    it('says that events are loading and hides the empty shapes', () => {
        const markup = render('month');
        expect(markup).toContain('Loading events');
        expect(markup).toContain('aria-hidden="true" inert=""');
    });
});
