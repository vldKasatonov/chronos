// Calendars of the signed-in user, stored by the API.
import http from './axiosInstance';
import { calendarFromApi, calendarToApi } from './mappers';

const path = (id, ...rest) => ['/calendars', encodeURIComponent(id), ...rest.map(encodeURIComponent)].join('/');

export const getMainCalendar = (calendars) => calendars.find((calendar) => calendar.type === 'main') ?? null;

// Calendar id of an event; events without one belong to the main calendar.
export const resolveCalendarId = (calendarId, calendars) =>
    !calendarId || calendarId === 'main' ? getMainCalendar(calendars)?.id ?? calendarId : calendarId;

export async function fetchCalendars({ silent = false } = {}) {
    const { data } = await http.get('/calendars', { silent });
    return (Array.isArray(data) ? data : []).map(calendarFromApi);
}

// With members and, for the owner, pending invites.
export async function fetchCalendar(id) {
    const { data } = await http.get(path(id));
    return calendarFromApi(data);
}

export async function createCalendar(values) {
    const { data } = await http.post('/calendars', calendarToApi(values));
    return calendarFromApi(data);
}

export async function updateCalendar(id, values) {
    const { data } = await http.patch(path(id), calendarToApi(values));
    return calendarFromApi(data);
}

export async function deleteCalendar(id) {
    await http.delete(path(id));
}

export async function setCalendarVisibility(id, visible) {
    await http.patch(path(id, 'visibility'), { is_hidden: !visible });
}

export async function addCalendarMember(id, email, role) {
    await http.post(path(id, 'members'), { email, role });
}

export async function updateCalendarMemberRole(id, userId, role) {
    await http.patch(path(id, 'members', userId), { role });
}

export async function removeCalendarMember(id, userId) {
    await http.delete(path(id, 'members', userId));
}

export async function cancelCalendarInvite(id, email) {
    await http.delete(path(id, 'invites', email));
}

// People with access besides the owner, as the calendar form edits them:
// members by user id, invitations of not yet registered people by email.
export function getCalendarParticipants(calendar) {
    const members = (calendar?.members ?? [])
        .filter((member) => member.role !== 'owner')
        .map(({ email, name, avatar, role, userId }) => ({ email, name, avatar, role, userId, status: 'member' }));
    const invites = (calendar?.pendingInvites ?? [])
        .map((invite) => ({ email: invite.email, role: invite.role, userId: null, status: 'pending' }));
    return [...members, ...invites];
}

// Adds the typed person (draft: { email, role }) to the list of the form: the new list, or the old one with an error.
export function addParticipant(participants, draft, ownEmail = '') {
    const email = draft.email.trim().toLowerCase();
    const fail = (error) => ({ participants, error });
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email address');
    if (email === ownEmail.trim().toLowerCase()) return fail('You are the owner of this calendar');
    if (participants.some((person) => person.email === email)) return fail('This participant is already added');
    return { participants: [...participants, { email, role: draft.role, status: 'pending' }], error: '' };
}

// Requests that turn the participants "before" into "after" (matched by email).
export function planParticipantChanges(before, after) {
    const byEmail = new Map(before.map((participant) => [participant.email, participant]));
    const nextEmails = new Set(after.map((participant) => participant.email));
    const changes = [];

    for (const participant of before) {
        if (nextEmails.has(participant.email)) continue;
        changes.push(participant.userId
            ? { type: 'remove', userId: participant.userId, email: participant.email }
            : { type: 'cancel', email: participant.email });
    }
    for (const participant of after) {
        const previous = byEmail.get(participant.email);
        if (!previous) {
            changes.push({ type: 'add', email: participant.email, role: participant.role });
        } else if (previous.role !== participant.role) {
            changes.push(previous.userId
                ? { type: 'role', userId: previous.userId, email: participant.email, role: participant.role }
                // A pending invite has no update request: it is sent again with the new role.
                : { type: 'reinvite', email: participant.email, role: participant.role });
        }
    }
    return changes;
}

// Applies the changes one by one; returns the ones that failed.
export async function applyParticipantChanges(calendarId, changes) {
    const failed = [];
    for (const change of changes) {
        try {
            if (change.type === 'add') await addCalendarMember(calendarId, change.email, change.role);
            if (change.type === 'remove') await removeCalendarMember(calendarId, change.userId);
            if (change.type === 'cancel') await cancelCalendarInvite(calendarId, change.email);
            if (change.type === 'role') await updateCalendarMemberRole(calendarId, change.userId, change.role);
            if (change.type === 'reinvite') {
                await cancelCalendarInvite(calendarId, change.email);
                await addCalendarMember(calendarId, change.email, change.role);
            }
        } catch (error) {
            failed.push({ ...change, error });
        }
    }
    return failed;
}

export async function leaveCalendar(id, userId) {
    await removeCalendarMember(id, userId);
}
