import http from './axiosInstance';
import {
    eventFromApi,
    eventRangeToQuery,
    eventToCreatePayload,
    eventToUpdatePayload,
} from './mappers';

const toEvents = (items) => (Array.isArray(items) ? items : []).map(eventFromApi);

export async function fetchVisibleEvents({ from, to, calendarIds, silent = false }) {
    if (!Array.isArray(calendarIds) || calendarIds.length === 0) return [];
    const { data } = await http.get('/events', {
        params: eventRangeToQuery({ from, to, calendarIds }),
        silent,
    });
    return toEvents(data);
}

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

export async function updateEvent(id, values) {
    const { data } = await http.patch(`/events/${id}`, eventToUpdatePayload(values));
    return eventFromApi(data);
}

export async function updateAttendees(event, wanted) {
    const path = `/events/${event.id}`;
    let { data: saved } = await http.get(path);
    const { added, removed } = planAttendeeChanges(event.attendees, saved.attendees, wanted);
    if (added.length) ({ data: saved } = await http.post(`${path}/attendees`, { emails: added }));
    for (const email of removed) {
        ({ data: saved } = await http.delete(`${path}/attendees/${encodeURIComponent(email)}`));
    }
    return eventFromApi(saved);
}

export async function deleteEvent(id) {
    await http.delete(`/events/${id}`);
}

export async function setTaskCompleted(id, completed) {
    const { data } = await http.patch(`/events/${id}`, { is_completed: completed });
    return eventFromApi(data);
}

export function planAttendeeChanges(original, saved, wanted) {
    const [before, now, after] = [original, saved, wanted].map((people) => people.map(({ email }) => email));
    return {
        added: after.filter((email) => !before.includes(email) && !now.includes(email)),
        removed: before.filter((email) => !after.includes(email) && now.includes(email)),
    };
}
