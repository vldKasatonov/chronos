import { describe, expect, it } from 'vitest';
import { validateLogin, validateProfile, validateRegistration, validateVerification } from './authValidation';

describe('email verification validation', () => {
    it('requires a 6-digit code', () => {
        expect(validateVerification({ otp: '12a' })).toEqual({
            otp: 'Enter the 6-digit code from the email.',
        });
        expect(validateVerification({ otp: '12345' })).toEqual({
            otp: 'Enter the 6-digit code from the email.',
        });
    });

    it('accepts a 6-digit code', () => {
        expect(validateVerification({ otp: ' 012345 ' })).toEqual({});
    });
});

describe('login validation', () => {
    it('requires an identifier and password', () => {
        expect(validateLogin({ identifier: '  ', password: '' })).toEqual({
            identifier: 'Username or email is required',
            password: 'Password is required',
        });
    });

    it('accepts a non-empty identifier and password', () => {
        expect(validateLogin({ identifier: ' user@example.com ', password: 'secret' })).toEqual({});
    });
});

describe('profile validation', () => {
    it('checks the username like the registration does', () => {
        expect(validateProfile({ login: ' Ada_123 ' })).toEqual({});
        for (const login of ['', 'ada', 'ada lovelace', 'ada-123', 'a'.repeat(33)]) {
            expect(validateProfile({ login })).toEqual({ login: 'Use 5–32 letters, numbers, or underscores.' });
        }
    });
});

describe('registration validation', () => {
    const validForm = {
        firstName: 'Ada',
        lastName: 'Lovelace',
        login: 'ada_123',
        email: 'ada@example.com',
        password: 'Chronos123',
        confirmPassword: 'Chronos123',
        region: 'PL',
    };

    it('accepts valid details', () => {
        expect(validateRegistration(validForm)).toEqual({});
    });

    it('requires a country', () => {
        expect(validateRegistration({ ...validForm, region: '' })).toEqual({
            region: 'Please choose your country.',
        });
    });

    it('reports invalid identity, email, password, and confirmation fields', () => {
        expect(validateRegistration({
            ...validForm,
            firstName: 'A1',
            login: 'ada',
            email: 'not-an-email',
            password: 'weak',
            confirmPassword: 'different',
        })).toMatchObject({
            firstName: 'Use 1–32 English letters.',
            login: 'Use 5–32 letters, numbers, or underscores.',
            email: 'Enter a valid email address.',
            password: 'Use 8–64 characters with uppercase, lowercase, and a number.',
            confirmPassword: 'Passwords do not match.',
        });
    });
});
