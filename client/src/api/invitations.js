import http from './axiosInstance';
import { eventFromApi } from './mappers';

// Fired after an answer, so the header counter updates without waiting for its next poll.
export const INVITATIONS_CHANGED = 'chronos:invitations-changed';
const LOOKAHEAD_DAYS = 366;

// Upcoming events the user is invited to (my_status is set only for them).
// The API returns declined invitations only for calendars the user is a member of, so most of them drop out.
export async function fetchInvitations({ silent = false, now = new Date() } = {}) {
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const to = new Date(from);
    to.setDate(to.getDate() + LOOKAHEAD_DAYS);
    const { data } = await http.get('/events', {
        params: { from: from.toISOString(), to: to.toISOString() },
        silent,
    });
    return (Array.isArray(data) ? data : [])
        .map(eventFromApi)
        .filter((event) => event.myStatus);
}

export const countPending = (invitations) =>
    invitations.filter((event) => event.myStatus === 'pending').length;

export async function respondToInvitation(id, status) {
    const { data } = await http.patch(`/events/${id}/rsvp`, { status });
    window.dispatchEvent(new Event(INVITATIONS_CHANGED));
    return eventFromApi(data);
}
