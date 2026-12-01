import { getCurrentUser } from './auth';
import { SAMPLE_EVENTS } from '../data/sampleEvents';

const CALENDARS_KEY = 'chronos_calendars';
const EVENTS_KEY = 'chronos_events';

const read = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export const getCalendars = () => {
    const currentUser = getCurrentUser();
    const owner = currentUser?.id ?? 'anonymous';
    const email = currentUser?.email?.trim().toLowerCase();
    const calendars = read(CALENDARS_KEY, []);
    return [
        { id: 'main', name: 'Main', role: 'owner', checked: true, owner },
        { id: 'holidays', name: 'National holidays', role: 'subscriber', checked: true, owner: 'system' },
        ...calendars.filter((calendar) =>
            calendar.owner === owner ||
            calendar.members?.includes(owner) ||
            calendar.coauthors?.some((coauthor) => coauthor.email === email)
        ),
    ];
};

export const createCalendar = (name, coauthorEmails = []) => {
    const owner = getCurrentUser()?.id ?? 'anonymous';
    const calendars = read(CALENDARS_KEY, []);
    const calendar = {
        id: `calendar-${Date.now()}`,
        name: name.trim(),
        role: 'owner',
        owner,
        checked: true,
        members: [owner],
        coauthors: coauthorEmails.map((email) => ({ email, role: 'co-author' })),
    };
    write(CALENDARS_KEY, [...calendars, calendar]);
    return calendar;
};

export const setCalendarVisible = (id, checked) => {
    const calendars = read(CALENDARS_KEY, []);
    write(CALENDARS_KEY, calendars.map((calendar) =>
        calendar.id === id ? { ...calendar, checked } : calendar
    ));
};

export const deleteCalendar = (id) => {
    write(CALENDARS_KEY, read(CALENDARS_KEY, []).filter((calendar) => calendar.id !== id));
    write(EVENTS_KEY, read(EVENTS_KEY, SAMPLE_EVENTS).filter((event) => event.calendarId !== id));
};

export const getEvents = () => read(EVENTS_KEY, SAMPLE_EVENTS);

export const saveEvent = (event) => {
    const events = read(EVENTS_KEY, SAMPLE_EVENTS);
    const saved = {
        id: event.id ?? `event-${Date.now()}`,
        ...event,
        owner: getCurrentUser()?.id ?? 'anonymous',
    };
    write(EVENTS_KEY, event.id
        ? events.map((item) => item.id === event.id ? saved : item)
        : [...events, saved]
    );
    return saved;
};

export const deleteEvent = (id) => {
    write(EVENTS_KEY, read(EVENTS_KEY, SAMPLE_EVENTS).filter((event) => event.id !== id));
};
