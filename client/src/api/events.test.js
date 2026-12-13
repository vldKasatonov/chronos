import { describe, expect, it } from 'vitest';
import { newInvitees } from './events';

describe('new invitees', () => {
    it('takes new, unique, lowercased emails of a meeting', () => {
        const known = new Set(['me@example.com', 'old@example.com']);
        expect(newInvitees({
            category: 'meeting',
            inviteEmail: 'New@Example.com, old@example.com, me@example.com, new@example.com, ',
        }, known)).toEqual(['new@example.com']);
    });

    it('ignores invitations for reminders and tasks', () => {
        expect(newInvitees({ category: 'task', inviteEmail: 'a@example.com' })).toEqual([]);
        expect(newInvitees({ category: 'reminder', inviteEmail: 'a@example.com' })).toEqual([]);
    });
});
