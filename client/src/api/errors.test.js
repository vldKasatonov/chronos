import { describe, expect, it } from 'vitest';
import { getApiToastMessage, getFieldErrors, normalizeApiError } from './errors';

describe('normalizeApiError', () => {
    it('maps server validation paths to registration fields', () => {
        const error = {
            response: {
                status: 422,
                data: {
                    errors: [
                        { path: ['username'], message: 'Username is too short.' },
                        { path: ['email'], message: 'Invalid email.' },
                    ],
                },
            },
        };

        expect(normalizeApiError(error)).toEqual({
            message: 'Please check the information you entered.',
            fieldErrors: {
                login: 'Username is too short.',
                email: 'Invalid email.',
            },
            status: 422,
        });
    });

    it('names a field by the last name in the path and shows the first issue of a 400', () => {
        const error = {
            response: {
                status: 400,
                data: {
                    errors: [
                        { path: ['attendees', 2], message: 'Invalid email' },
                        { path: ['title'], message: 'Title is required' },
                        { path: ['title'], message: 'Second title issue' },
                    ],
                },
            },
        };

        expect(normalizeApiError(error).message).toBe('Invalid email');
        expect(getFieldErrors(error)).toEqual({ attendees: 'Invalid email', title: 'Title is required' });
        expect(getFieldErrors({ response: { status: 500, data: {} } })).toEqual({});
    });

    it('provides useful messages for network and authentication errors', () => {
        expect(normalizeApiError({ code: 'ERR_NETWORK' }).message)
            .toBe('Could not connect to the server. Please try again.');
        expect(normalizeApiError({ response: { status: 401, data: {} } }).message)
            .toBe('Invalid username/email or password.');
    });

    it('keeps API toast messages short and uses the server message for sign-in failures', () => {
        expect(getApiToastMessage({
            response: {
                status: 401,
                data: { message: 'Invalid username/email or password.' },
            },
        })).toBe('Invalid username/email or password.');
        const message = getApiToastMessage({
            response: { status: 400, data: { message: 'x'.repeat(140) } },
        });
        expect(message.length).toBeLessThanOrEqual(100);
    });
});
