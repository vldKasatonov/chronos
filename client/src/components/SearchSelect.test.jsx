import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import SearchSelect from './SearchSelect';
import { filterOptions, normalizeSearchText } from './searchSelectUtils';

const countries = [
    { value: 'BA', label: 'Bosnia and Herzegovina' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'TR', label: 'Türkiye' },
    { value: 'UA', label: 'Ukraine' },
    { value: 'US', label: 'United States' },
];

const labels = (options) => options.map((option) => option.label);

describe('search select filtering', () => {
    it('returns every option for an empty query', () => {
        expect(filterOptions(countries, '  ')).toBe(countries);
    });

    it('puts label starts before word starts and other matches', () => {
        expect(labels(filterOptions(countries, 'u'))).toEqual(['United Kingdom', 'Ukraine', 'United States', 'Türkiye']);
        expect(labels(filterOptions(countries, 'king'))).toEqual(['United Kingdom']);
        expect(labels(filterOptions(countries, 'herz'))).toEqual(['Bosnia and Herzegovina']);
    });

    it('ignores case and accents and finds a country by its code', () => {
        expect(normalizeSearchText(' Türkiye ')).toBe('turkiye');
        expect(labels(filterOptions(countries, 'TURK'))).toEqual(['Türkiye']);
        expect(labels(filterOptions(countries, 'gb'))).toEqual(['United Kingdom']);
    });

    it('returns nothing when no option matches', () => {
        expect(filterOptions(countries, 'xyz')).toEqual([]);
    });
});

describe('SearchSelect', () => {
    it('renders a labelled combobox showing the selected option', () => {
        const markup = renderToStaticMarkup(
            <SearchSelect label="Country:" name="region" value="UA" options={countries} onChange={() => {}}
                hint="Used to show national holidays." />
        );
        expect(markup).toContain('for="region"');
        expect(markup).toContain('role="combobox"');
        expect(markup).toContain('value="Ukraine"');
        expect(markup).toContain('aria-expanded="false"');
        expect(markup).toContain('aria-describedby="region-hint"');
        expect(markup).not.toContain('role="listbox"');
    });
});
