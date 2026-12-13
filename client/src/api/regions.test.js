import { describe, expect, it } from 'vitest';
import { toRegionOptions, withRegion } from './regions';

describe('region options', () => {
    it('maps API countries to sorted options and skips invalid codes', () => {
        expect(toRegionOptions([
            { code: 'UA', name: 'Ukraine' },
            { code: 'xx', name: 'Broken' },
            { code: 'AT', name: 'Austria' },
            null,
        ])).toEqual([
            { value: 'AT', label: 'Austria' },
            { value: 'UA', label: 'Ukraine' },
        ]);
    });

    it('returns an empty list for an unexpected response', () => {
        expect(toRegionOptions({ error: 'nope' })).toEqual([]);
    });

    it('adds the selected region when it is missing', () => {
        const options = [{ value: 'UA', label: 'Ukraine' }];
        expect(withRegion(options, 'UA')).toBe(options);
        expect(withRegion(options, 'JP')).toEqual([{ value: 'JP', label: 'JP' }, ...options]);
    });
});
