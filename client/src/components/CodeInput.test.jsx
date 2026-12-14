import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import CodeInput from './CodeInput';
import { cleanCode } from './codeInputUtils';

describe('cleanCode', () => {
    it('keeps only digits, up to the length', () => {
        expect(cleanCode(' 12-34 567 ', 6)).toBe('123456');
        expect(cleanCode('ab', 6)).toBe('');
        expect(cleanCode(undefined, 6)).toBe('');
    });
});

describe('CodeInput', () => {
    it('renders one box per digit with the value spread across them', () => {
        const html = renderToStaticMarkup(
            <CodeInput label="Code" name="otp" value="12" onChange={() => {}} />,
        );
        expect(html.match(/class="code-input-box"/g)).toHaveLength(6);
        expect(html).toContain('id="otp"');
        expect(html).toMatch(/autocomplete="one-time-code"/i);
        expect(html).toContain('value="1"');
        expect(html).toContain('value="2"');
        expect(html.match(/value=""/g)).toHaveLength(4);
        expect(html).toContain('class="form-label"');
    });

    it('keeps a hidden label for screen readers', () => {
        const html = renderToStaticMarkup(
            <CodeInput label="Verification code" hideLabel name="otp" value="" onChange={() => {}} />,
        );
        expect(html).toContain('class="visually-hidden"');
        expect(html).toContain('Verification code');
    });
});
