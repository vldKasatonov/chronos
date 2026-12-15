import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AVATARS } from '../data/avatars';
import Avatar from './Avatar';

describe('Avatar', () => {
    it('shows the chosen picture', () => {
        const markup = renderToStaticMarkup(<Avatar avatar="leo" name="Ada" />);
        expect(markup).toContain('<img');
        expect(markup).not.toContain('>A<');
    });

    it('shows the first letter when there is no picture or it is unknown', () => {
        expect(renderToStaticMarkup(<Avatar avatar="" name=" ada" />)).toContain('>A<');
        expect(renderToStaticMarkup(<Avatar avatar="dragon" name="Ada" />)).toContain('>A<');
        expect(renderToStaticMarkup(<Avatar />)).toContain('>?<');
    });

    it('has twelve different pictures', () => {
        expect(new Set(AVATARS.map((item) => item.id)).size).toBe(12);
        expect(new Set(AVATARS.map((item) => item.src)).size).toBe(12);
    });
});
