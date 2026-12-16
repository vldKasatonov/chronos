import http from './axiosInstance';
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

// Saves the form values; the people of an arrangement are added and removed after the event itself.
export async function updateEvent(event, values) {
    const { data } = await http.patch(`/events/${event.id}`, eventToUpdatePayload(values));
    const { added, removed } = planAttendeeChanges(event, data, values);
    let saved = data;
    if (added.length) ({ data: saved } = await http.post(`/events/${event.id}/attendees`, { emails: added }));
    for (const email of removed) {
        ({ data: saved } = await http.delete(`/events/${event.id}/attendees/${encodeURIComponent(email)}`));
    }
    return eventFromApi(saved);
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

// What changed in the form (values) since it was opened (original). saved is the event as the server has it now:
// someone may have joined or left meanwhile, and the API refuses to add or remove a person twice.
export function planAttendeeChanges(original, saved, values) {
    if ((values.category ?? 'arrangement') !== 'arrangement') return { added: [], removed: [] };
    const toEmails = (event) => (event.attendees ?? []).map((attendee) => attendee.email);
    const before = toEmails(original);
    const now = toEmails(saved);
    const wanted = toEmails(values);
    return {
        added: wanted.filter((email) => !before.includes(email) && !now.includes(email)),
        removed: before.filter((email) => !wanted.includes(email) && now.includes(email)),
    };
}
