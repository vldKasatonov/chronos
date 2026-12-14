import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./auth', () => ({
    getCurrentUser: vi.fn(),
}));

import { getCurrentUser } from './auth';
import { getSharedProfileData } from './calendar';

const storage = new Map();
const localStorageMock = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
};

const owner = {
    id: 'owner-1',
    email: 'owner@example.com',
    region: 'UA',
};
const guest = {
    id: 'guest-1',
    email: 'guest@example.com',
    region: 'UA',
};

describe('shared profile data', () => {
    beforeEach(() => {
        storage.clear();
        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true,
            value: localStorageMock,
        });
        getCurrentUser.mockReturnValue(owner);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('returns only calendars and events accessible to both users', () => {
        localStorage.setItem('chronos_calendars', JSON.stringify([
            {
                id: 'shared-1',
                name: 'Team',
                color: 'green',
                owner: owner.id,
                members: [owner.id, guest.id],
                coauthors: [],
            },
            {
                id: 'private-1',
                name: 'Private',
                owner: owner.id,
                members: [owner.id],
                coauthors: [],
            },
        ]));
        localStorage.setItem('chronos_events', JSON.stringify([
            { id: 'shared-event', title: 'Planning', date: '2026-03-20', calendarId: 'shared-1' },
            { id: 'private-event', title: 'Personal', date: '2026-03-20', calendarId: 'private-1' },
        ]));

        expect(getSharedProfileData(guest)).toEqual({
            calendars: [{
                id: 'shared-1',
                name: 'Team',
                description: '',
                color: 'green',
            }],
            events: [{
                id: 'shared-event',
                title: 'Planning',
                date: '2026-03-20',
                start: '',
                end: '',
                category: 'meeting',
                calendarName: 'Team',
            }],
        });
    });

    it('includes an event invitation only after the other user accepts it', () => {
        localStorage.setItem('chronos_events', JSON.stringify([
            { id: 'invited-event', title: 'Review', date: '2026-03-20', calendarId: 'main', owner: owner.id },
        ]));
        localStorage.setItem('chronos_event_invitations', JSON.stringify([{
            id: 'event-invite-1',
            eventId: 'invited-event',
            senderEmail: owner.email,
            email: guest.email,
            status: 'pending',
        }]));

        expect(getSharedProfileData(guest).events).toEqual([]);

        localStorage.setItem('chronos_event_invitations', JSON.stringify([{
            id: 'event-invite-1',
            eventId: 'invited-event',
            senderEmail: owner.email,
            email: guest.email,
            status: 'accepted',
        }]));
        expect(getSharedProfileData(guest).events).toHaveLength(1);
        expect(getSharedProfileData(guest).events[0]).toMatchObject({
            id: 'invited-event',
            title: 'Review',
            calendarName: 'Invited event',
        });
    });
});
