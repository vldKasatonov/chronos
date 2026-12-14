import { beforeEach, describe, expect, it, vi } from 'vitest';

const sessionMocks = vi.hoisted(() => ({
    clearSession: vi.fn(),
    getStoredUser: vi.fn(),
    getToken: vi.fn(() => 'token'),
    saveSession: vi.fn(),
    updateStoredUser: vi.fn(),
}));

vi.mock('./session', () => sessionMocks);

import { getCurrentUser, getPublicUserProfiles, updateProfile } from './auth';

const storage = new Map();
const localStorageMock = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
};

describe('updateProfile', () => {
    const storedAccount = {
        id: 'user-1',
        fullName: 'Ada Lovelace',
        login: 'ada_l',
        email: 'ada@example.com',
        region: 'UA',
        password: 'Chronos123',
    };

    beforeEach(() => {
        storage.clear();
        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true,
            value: localStorageMock,
        });
        sessionMocks.getStoredUser.mockReturnValue({
            id: 'user-1',
            fullName: 'Ada Lovelace',
            login: 'ada_l',
            email: 'ada@example.com',
            region: 'UA',
        });
        sessionMocks.updateStoredUser.mockImplementation((updates) => ({
            ...sessionMocks.getStoredUser(),
            ...updates,
        }));
    });

    it('saves display name and holiday region for later frontend sign-ins', () => {
        localStorage.setItem('chronos_users', JSON.stringify([storedAccount]));

        expect(updateProfile({ fullName: 'Ada Byron', region: 'GB' })).toMatchObject({
            fullName: 'Ada Byron',
            region: 'GB',
        });

        const users = JSON.parse(localStorage.getItem('chronos_users'));
        expect(users[0]).toMatchObject({ fullName: 'Ada Byron', region: 'GB' });

        sessionMocks.getStoredUser.mockReturnValue({
            id: 'user-1',
            fullName: 'Ada Lovelace',
            login: 'ada_l',
            email: 'ada@example.com',
            region: 'UA',
        });
        expect(getCurrentUser()).toMatchObject({ fullName: 'Ada Byron', region: 'GB' });
    });

    it('updates local sign-in details, avatar, and password after verifying the current password', () => {
        localStorage.setItem('chronos_users', JSON.stringify([storedAccount]));

        const updated = updateProfile({
            avatar: 'data:image/png;base64,avatar',
            currentPassword: 'Chronos123',
            email: 'ada.new@example.com',
            fullName: 'Ada Byron',
            login: 'ada_byron',
            newPassword: 'NewChronos456',
            region: 'GB',
        });

        expect(updated).toMatchObject({
            avatar: 'data:image/png;base64,avatar',
            email: 'ada.new@example.com',
            fullName: 'Ada Byron',
            login: 'ada_byron',
            region: 'GB',
        });
        expect(JSON.parse(localStorage.getItem('chronos_users'))[0]).toMatchObject({
            email: 'ada.new@example.com',
            login: 'ada_byron',
            password: 'NewChronos456',
        });
    });

    describe('public user profiles', () => {
        beforeEach(() => {
            storage.clear();
            Object.defineProperty(globalThis, 'localStorage', {
                configurable: true,
                value: localStorageMock,
            });
            sessionMocks.getStoredUser.mockReturnValue({
                id: 'user-1',
                fullName: 'Ada Lovelace',
                login: 'ada_l',
                email: 'ada@example.com',
                region: 'UA',
            });
        });

        it('resolves multiple author profiles in one lookup and keeps input order', () => {
            localStorage.setItem('chronos_users', JSON.stringify([
                {
                    id: 'user-1',
                    fullName: 'Ada Lovelace',
                    login: 'ada_l',
                    email: 'ada@example.com',
                    region: 'UA',
                },
                {
                    id: 'user-2',
                    fullName: 'Grace Hopper',
                    login: 'grace_h',
                    email: 'grace@example.com',
                    avatar: 'data:image/webp;base64,avatar',
                },
            ]));

            expect(getPublicUserProfiles(['user-2', 'ada_l', 'unknown'])).toEqual([
                {
                    id: 'user-2',
                    fullName: 'Grace Hopper',
                    login: 'grace_h',
                    email: 'grace@example.com',
                    avatar: 'data:image/webp;base64,avatar',
                },
                {
                    id: 'user-1',
                    fullName: 'Ada Lovelace',
                    login: 'ada_l',
                    email: 'ada@example.com',
                    avatar: '',
                },
                null,
            ]);
        });
    });

    it('does not change credentials when the current password is incorrect', () => {
        localStorage.setItem('chronos_users', JSON.stringify([storedAccount]));

        expect(() => updateProfile({
            currentPassword: 'incorrect',
            email: 'ada.new@example.com',
        })).toThrow('Enter your current password to change sign-in details.');
        expect(JSON.parse(localStorage.getItem('chronos_users'))[0]).toEqual(storedAccount);
    });
});
