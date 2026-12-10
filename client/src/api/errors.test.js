import { describe, expect, it } from 'vitest';
import { getApiToastMessage, normalizeApiError } from './errors';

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
