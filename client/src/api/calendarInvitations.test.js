import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./auth', () => ({
    getCurrentUser: vi.fn(),
}));

import { getCurrentUser } from './auth';
import {
    acceptCalendarInvitation,
    createCalendar,
    getCalendarInvitations,
    getNotifications,
    inviteCalendarMember,
} from './calendar';

const storage = new Map();
const localStorageMock = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
};

describe('calendar invitations', () => {
    beforeEach(() => {
        storage.clear();
        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true,
            value: localStorageMock,
        });
        getCurrentUser.mockReturnValue({
            id: 'owner-1',
            fullName: 'Calendar Owner',
            email: 'owner@example.com',
        });
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('preserves an accepted invitation when the calendar owner saves the calendar again', () => {
        const calendar = createCalendar({ name: 'Shared calendar' });
        const invitation = inviteCalendarMember(calendar.id, 'guest@example.com', 'editor');

        getCurrentUser.mockReturnValue({
            id: 'guest-1',
            email: 'guest@example.com',
        });
        expect(acceptCalendarInvitation(invitation.id)).not.toBeNull();

        getCurrentUser.mockReturnValue({
            id: 'owner-1',
            fullName: 'Calendar Owner',
            email: 'owner@example.com',
        });
        const updatedInvitation = inviteCalendarMember(calendar.id, 'guest@example.com', 'viewer');

        expect(updatedInvitation).toMatchObject({
            id: invitation.id,
            role: 'viewer',
            status: 'accepted',
        });
        expect(getCalendarInvitations(calendar.id)).toContainEqual(updatedInvitation);

        getCurrentUser.mockReturnValue({
            id: 'guest-1',
            email: 'guest@example.com',
        });
        expect(getNotifications()[0]).toMatchObject({
            invitationId: invitation.id,
            responseStatus: 'accepted',
        });
    });
});
