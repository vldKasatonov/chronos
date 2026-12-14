import { describe, expect, it } from 'vitest';
import { removeLegacyStorage } from './session';

const createStorage = (entries) => {
    const map = new Map(Object.entries(entries));
    return {
        get length() {
            return map.size;
        },
        key: (index) => [...map.keys()][index] ?? null,
        removeItem: (key) => map.delete(key),
        keys: () => [...map.keys()].sort(),
    };
};

describe('legacy storage cleanup', () => {
    it('removes data of the local-only version and keeps the session and preferences', () => {
        const storage = createStorage({
            chronos_users: '[]',
            chronos_profile_overrides: '{}',
            chronos_events: '[]',
            chronos_notifications: '[]',
            'chronos_region_one@example.com': 'UA',
            chronos_token: 'token',
            chronos_user: '{}',
            'chronos_event_category_visibility_user-1': '{}',
        });

        removeLegacyStorage(storage);

        expect(storage.keys()).toEqual([
            'chronos_event_category_visibility_user-1',
            'chronos_token',
            'chronos_user',
        ]);
    });
});
