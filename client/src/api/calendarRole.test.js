import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./auth', () => ({ getCurrentUser: vi.fn() }));

import { getCurrentUser } from './auth';
import { getCalendarRole } from './calendar';

describe('getCalendarRole', () => {
    afterEach(() => vi.clearAllMocks());

    it('returns viewer when no calendar is provided', () => {
        expect(getCalendarRole(null)).toBe('viewer');
    });

    it('recognizes the current user as owner of a fixed calendar', () => {
        getCurrentUser.mockReturnValue({ id: 'user-1' });
        expect(getCalendarRole({ fixed: true, owner: 'user-1' })).toBe('owner');
    });

    it.each(['owner', 'editor', 'viewer'])('returns the explicit %s role', (role) => {
        expect(getCalendarRole({ role })).toBe(role);
    });

    it('defaults unknown roles to viewer', () => {
        expect(getCalendarRole({ role: 'subscriber' })).toBe('viewer');
    });
});
