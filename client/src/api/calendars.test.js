import { describe, expect, it } from 'vitest';
import { addParticipant, getCalendarParticipants, planParticipantChanges, resolveCalendarId } from './calendars';

const calendars = [
    { id: '66aa00000000000000000010', type: 'main' },
    { id: 'holidays', type: 'holidays' },
];

describe('calendar ids', () => {
    it('resolves missing and "main" ids to the main calendar', () => {
        expect(resolveCalendarId(undefined, calendars)).toBe('66aa00000000000000000010');
        expect(resolveCalendarId('main', calendars)).toBe('66aa00000000000000000010');
        expect(resolveCalendarId('holidays', calendars)).toBe('holidays');
        expect(resolveCalendarId('main', [])).toBe('main');
    });
});

describe('calendar participants', () => {
    it('lists members without the owner, then pending invites', () => {
        expect(getCalendarParticipants({
            members: [
                { userId: 'u1', email: 'owner@example.com', role: 'owner' },
                { userId: 'u2', email: 'ed@example.com', role: 'editor' },
            ],
            pendingInvites: [{ email: 'new@example.com', role: 'viewer' }],
        })).toEqual([
            { email: 'ed@example.com', role: 'editor', userId: 'u2', status: 'member' },
            { email: 'new@example.com', role: 'viewer', userId: null, status: 'pending' },
        ]);
        expect(getCalendarParticipants(null)).toEqual([]);
    });

    it('plans adds, removals, role changes and re-invites', () => {
        const before = [
            { email: 'keep@example.com', role: 'viewer', userId: 'u1' },
            { email: 'promote@example.com', role: 'viewer', userId: 'u2' },
            { email: 'gone@example.com', role: 'editor', userId: 'u3' },
            { email: 'invited@example.com', role: 'viewer', userId: null },
            { email: 'cancel@example.com', role: 'viewer', userId: null },
        ];
        const after = [
            { email: 'keep@example.com', role: 'viewer' },
            { email: 'promote@example.com', role: 'editor' },
            { email: 'invited@example.com', role: 'editor' },
            { email: 'new@example.com', role: 'viewer' },
        ];
        expect(planParticipantChanges(before, after)).toEqual([
            { type: 'remove', userId: 'u3', email: 'gone@example.com' },
            { type: 'cancel', email: 'cancel@example.com' },
            { type: 'role', userId: 'u2', email: 'promote@example.com', role: 'editor' },
            { type: 'reinvite', email: 'invited@example.com', role: 'editor' },
            { type: 'add', email: 'new@example.com', role: 'viewer' },
        ]);
    });

    it('adds a typed person once and never the owner', () => {
        const list = [{ email: 'ed@example.com', role: 'editor', status: 'member' }];
        const add = (email) => addParticipant(list, { email, role: 'viewer' }, 'Me@example.com');
        expect(add(' New@Example.com ')).toEqual({
            participants: [...list, { email: 'new@example.com', role: 'viewer', status: 'pending' }], error: '',
        });
        for (const email of ['', 'wrong', 'ED@example.com', 'me@example.com']) {
            expect(add(email).participants).toBe(list);
            expect(add(email).error).not.toBe('');
        }
    });

    it('plans nothing when nothing changed', () => {
        const same = [{ email: 'a@example.com', role: 'viewer', userId: 'u1' }];
        expect(planParticipantChanges(same, same)).toEqual([]);
    });
});
