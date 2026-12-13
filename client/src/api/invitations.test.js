import { beforeEach, describe, expect, it, vi } from 'vitest';

const get = vi.fn();
vi.mock('./axiosInstance', () => ({ default: { get: (...args) => get(...args) } }));

const { countPending, fetchInvitations } = await import('./invitations');

const apiEvent = (id, myStatus) => ({
    id,
    calendar_id: 'c1',
    title: `Event ${id}`,
    category: 'arrangement',
    start_at: '2026-12-15T08:00:00.000Z',
    end_at: '2026-12-15T09:00:00.000Z',
    is_all_day: false,
    color: '#3a6fd8',
    attendees: [],
    my_status: myStatus,
});

describe('invitations', () => {
    beforeEach(() => get.mockReset());

    it('keeps only events the user is invited to, for a year from today', async () => {
        get.mockResolvedValue({ data: [apiEvent('a', null), apiEvent('b', 'pending'), apiEvent('c', 'accepted')] });

        const items = await fetchInvitations({ now: new Date(2026, 11, 13, 15, 30) });

        expect(items.map((item) => [item.id, item.myStatus])).toEqual([['b', 'pending'], ['c', 'accepted']]);
        const { params } = get.mock.calls[0][1];
        expect(params.from).toBe(new Date(2026, 11, 13).toISOString());
        expect(params.to).toBe(new Date(2027, 11, 14).toISOString());
    });

    it('counts unanswered invitations', () => {
        expect(countPending([{ myStatus: 'pending' }, { myStatus: 'accepted' }, { myStatus: 'pending' }])).toBe(2);
    });
});
