import http from './axiosInstance';
import { getCurrentUser } from './auth';
import {
    eventFromApi,
    eventRangeToQuery,
    eventToCreatePayload,
    eventToUpdatePayload,
} from './mappers';

const toEvents = (items) => (Array.isArray(items) ? items : []).map(eventFromApi);

// Events of the visible days (both included) with national holidays, when the "holidays" id is in calendarIds.
export async function fetchVisibleEvents({ from, to, calendarIds, silent = false }) {
    if (!Array.isArray(calendarIds) || calendarIds.length === 0) return [];
    const { data } = await http.get('/events', {
        params: eventRangeToQuery({ from, to, calendarIds }),
        silent,
    });
    return toEvents(data);
}

// Search by title, description and location in the given calendars, hidden ones included.
export async function searchEvents(query, { calendarIds, categories } = {}) {
    const params = { q: query.trim() };
    if (calendarIds?.length) params.calendars = calendarIds.join(',');
    if (categories?.length) Object.assign(params, eventRangeToQuery({ categories }));
    const { data } = await http.get('/events', { params, silent: true });
    return toEvents(data);
}

export async function fetchEvent(id, { silent = false } = {}) {
    const { data } = await http.get(`/events/${id}`, { silent });
    return eventFromApi(data);
}

export async function createEvent(values) {
    const { data } = await http.post('/events', eventToCreatePayload(values));
    return eventFromApi(data);
}

// Saves the form values; new invitees of an arrangement are added after the event itself.
export async function updateEvent(event, values) {
    const { data } = await http.patch(`/events/${event.id}`, eventToUpdatePayload(values));
    // The API refuses (409) a request that has nobody new: the author and invited people are skipped.
    const known = new Set([
        getCurrentUser()?.email,
        ...(event.attendees ?? []).map((attendee) => attendee.email),
    ].filter(Boolean).map((email) => email.toLowerCase()));
    const emails = newInvitees(values, known);
    if (!emails.length) return eventFromApi(data);
    const { data: withAttendees } = await http.post(`/events/${event.id}/attendees`, { emails });
    return eventFromApi(withAttendees);
}

export async function deleteEvent(id) {
    await http.delete(`/events/${id}`);
}

export async function setEventColor(id, colorHex) {
    const { data } = await http.patch(`/events/${id}`, { color: colorHex });
    return eventFromApi(data);
}

export async function setTaskCompleted(id, completed) {
    const { data } = await http.patch(`/events/${id}`, { is_completed: completed });
    return eventFromApi(data);
}

export function newInvitees(values, known = new Set()) {
    if ((values.category ?? 'meeting') !== 'meeting') return [];
    return [...new Set(String(values.inviteEmail ?? '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email && !known.has(email)))];
}
