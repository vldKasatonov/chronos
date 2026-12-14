import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./auth', () => ({
    getCurrentUser: vi.fn(),
}));

import { getCurrentUser } from './auth';
import {
    acceptCalendarInvitation,
    createCalendar,
    declineCalendarInvitation,
    getCalendarInvitations,
    getNotifications,
    inviteCalendarMember,
    migrateLocalEmailReferences,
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

    it('persists a declined calendar invitation', () => {
        const calendar = createCalendar({ name: 'Shared calendar' });
        const invitation = inviteCalendarMember(calendar.id, 'guest@example.com', 'viewer');

        getCurrentUser.mockReturnValue({
            id: 'guest-1',
            email: 'guest@example.com',
        });
        declineCalendarInvitation(invitation.id);

        expect(getCalendarInvitations(calendar.id)).toContainEqual(
            expect.objectContaining({ id: invitation.id, status: 'declined' })
        );
        expect(getNotifications()[0]).toMatchObject({
            invitationId: invitation.id,
            responseStatus: 'declined',
        });
    });

    it('migrates shared calendar and notification references when the account email changes', () => {
        localStorage.setItem('chronos_calendars', JSON.stringify([{
            id: 'shared-1',
            coauthors: [{ email: 'old@example.com', role: 'editor' }],
        }]));
        localStorage.setItem('chronos_calendar_invitations', JSON.stringify([{
            id: 'invite-1',
            email: 'old@example.com',
            senderEmail: 'old@example.com',
        }]));
        localStorage.setItem('chronos_event_invitations', JSON.stringify([{
            id: 'event-invite-1',
            email: 'old@example.com',
        }]));
        localStorage.setItem('chronos_notifications', JSON.stringify([{
            id: 'notification-1',
            recipientEmail: 'old@example.com',
            senderEmail: 'old@example.com',
        }]));

        migrateLocalEmailReferences('OLD@example.com', 'new@example.com');

        expect(JSON.parse(localStorage.getItem('chronos_calendars'))[0].coauthors[0].email)
            .toBe('new@example.com');
        expect(JSON.parse(localStorage.getItem('chronos_calendar_invitations'))[0])
            .toMatchObject({ email: 'new@example.com', senderEmail: 'new@example.com' });
        expect(JSON.parse(localStorage.getItem('chronos_event_invitations'))[0].email)
            .toBe('new@example.com');
        expect(JSON.parse(localStorage.getItem('chronos_notifications'))[0])
            .toMatchObject({ recipientEmail: 'new@example.com', senderEmail: 'new@example.com' });
    });
});
