import { describe, expect, it } from 'vitest';
import { getDayFill } from './dayFill';

const fill = (...colors) => getDayFill(colors.map((color) => ({ color })));

describe('day fill', () => {
    it('is empty without events and plain for one color', () => {
        expect(fill()).toBeUndefined();
        expect(fill('green', 'green')).toBe('color-mix(in srgb, #83B366 55%, #ffffff)');
    });

    it('splits the day between different colors, three at most', () => {
        expect(fill('green', 'red')).toMatch(/^linear-gradient\(.*#83B366.* 0% 50%.*#F3000E.* 50% 100%\)$/);
        expect(fill('green', 'red', 'blue', 'sand').match(/color-mix/g)).toHaveLength(3);
    });
});
