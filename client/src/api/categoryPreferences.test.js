import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./auth', () => ({
    getCurrentUser: vi.fn(),
}));

import { getCurrentUser } from './auth';
import { getCategoryVisibility, setCategoryVisible } from './categoryPreferences';

const storage = new Map();
const localStorageMock = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
};

describe('category preferences', () => {
    beforeEach(() => {
        storage.clear();
        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true,
            value: localStorageMock,
        });
        getCurrentUser.mockReturnValue({ id: 'user-1', email: 'one@example.com' });
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('persists category visibility for the current user', () => {
        setCategoryVisible('task', false);

        expect(getCategoryVisibility()).toEqual({
            arrangement: true,
            reminder: true,
            task: false,
        });
    });

    it('shows all categories when none was saved as visible', () => {
        for (const category of ['arrangement', 'reminder', 'task']) setCategoryVisible(category, false);
        expect(getCategoryVisibility()).toEqual({ arrangement: true, reminder: true, task: true });

        setCategoryVisible('task', false);
        expect(getCategoryVisibility()).toEqual({ arrangement: true, reminder: true, task: false });
    });

    it('keeps preferences separate between users', () => {
        setCategoryVisible('reminder', false);
        getCurrentUser.mockReturnValue({ id: 'user-2', email: 'two@example.com' });

        expect(getCategoryVisibility()).toEqual({
            arrangement: true,
            reminder: true,
            task: true,
        });
    });
});
