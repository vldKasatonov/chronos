import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Input from './Input';

describe('Input', () => {
    it('adds a show-password button to password fields', () => {
        const markup = renderToStaticMarkup(
            <Input label="Password:" name="password" type="password" value="" onChange={() => {}} />
        );
        expect(markup).toContain('type="password"');
        expect(markup).toContain('aria-label="Hold to show password"');
        expect(markup).toContain('aria-controls="password"');
    });

    it('has no show-password button on other fields', () => {
        const markup = renderToStaticMarkup(
            <Input label="Email:" name="email" type="email" value="" onChange={() => {}} />
        );
        expect(markup).not.toContain('show password');
    });
});
