import { getCurrentUser } from './auth';
import { SAMPLE_EVENTS } from '../data/sampleEvents';
import { getNationalHolidayEvents } from '../data/holidays';
import { EVENT_CATEGORY_OPTIONS } from '../data/eventCategories';

const CALENDARS_KEY = 'chronos_calendars';
const EVENTS_KEY = 'chronos_events';
const VISIBILITY_KEY = 'chronos_calendar_visibility';
const CATEGORY_VISIBILITY_KEY = 'chronos_event_category_visibility';
const SAMPLE_HOLIDAY_IDS = new Set(
    SAMPLE_EVENTS.filter((event) => event.calendarId === 'holidays').map((event) => event.id)
);

const read = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const getCategoryVisibilityKey = () => {
    const user = getCurrentUser();
    const identity = user?.id ?? user?.email?.trim().toLowerCase() ?? 'anonymous';
    return `${CATEGORY_VISIBILITY_KEY}_${identity}`;
};

export const getCategoryVisibility = () => {
    const stored = read(getCategoryVisibilityKey(), {});
    return Object.fromEntries(EVENT_CATEGORY_OPTIONS.map(({ value }) => [
        value,
        stored[value] !== false,
    ]));
};

export const setCategoryVisible = (category, visible) => {
    const key = getCategoryVisibilityKey();
    const visibility = read(key, {});
    write(key, { ...visibility, [category]: visible });
};

const createCalendarId = (calendars) => {
    let id;
    do {
        const uniquePart = globalThis.crypto?.randomUUID?.()
            ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        id = `calendar-${uniquePart}`;
    } while (calendars.some((calendar) => calendar.id === id));
    return id;
};

export const getCalendars = () => {
    const currentUser = getCurrentUser();
    const owner = currentUser?.id ?? 'anonymous';
    const email = currentUser?.email?.trim().toLowerCase();
    const storedById = new Map();
    read(CALENDARS_KEY, []).forEach((calendar) => {
        const isAccessible = calendar.owner === owner ||
            calendar.members?.includes(owner) ||
            calendar.coauthors?.some((coauthor) => coauthor.email === email);
        if (isAccessible && !storedById.has(calendar.id)) {
            storedById.set(calendar.id, calendar);
        }
    });
    const stored = [...storedById.values()];
    const region = currentUser?.region ?? 'UA';
    const visibility = read(VISIBILITY_KEY, {});
    if (visibility.main === undefined) visibility.main = true;
    if (visibility.holidays === undefined) visibility.holidays = true;

    return [
        {
            id: 'main',
            name: 'Main',
            description: 'Default calendar',
            color: 'blue',
            role: 'owner',
            type: 'main',
            checked: true,
            fixed: true,
            owner,
        },
        {
            id: 'holidays',
            name: 'National holidays',
            description: `National holidays for ${region}`,
            color: 'red',
            role: 'subscriber',
            type: 'holidays',
            checked: visibility.holidays !== false,
            fixed: true,
            readonly: true,
            region,
            owner: 'system',
        },
        ...stored.map((calendar) => ({
            ...calendar,
            role: calendar.owner === owner ? 'owner' : 'co-author',
            checked: calendar.checked !== false,
        })),
    ];
};

export const createCalendar = ({ name, description = '', color = 'blue', coauthorEmails = [] }) => {
    const owner = getCurrentUser()?.id ?? 'anonymous';
    const calendars = read(CALENDARS_KEY, []);
    const calendar = {
        id: createCalendarId(calendars),
        name: name.trim(),
        description: description.trim(),
        color,
        role: 'owner',
        type: 'custom',
        checked: true,
        owner,
        members: [owner],
        coauthors: coauthorEmails.map((email) => ({ email, role: 'co-author' })),
    };
    write(CALENDARS_KEY, [...calendars, calendar]);
    return calendar;
};

export const updateCalendar = (id, updates) => {
    const calendars = read(CALENDARS_KEY, []);
    const updated = calendars.map((calendar) =>
        calendar.id === id
            ? {
                ...calendar,
                name: updates.name?.trim() || calendar.name,
                description: updates.description?.trim() ?? calendar.description,
                color: updates.color ?? calendar.color,
                coauthors: updates.coauthorEmails
                    ? updates.coauthorEmails.map((email) => ({ email, role: 'co-author' }))
                    : calendar.coauthors,
            }
            : calendar
    );
    write(CALENDARS_KEY, updated);
    return updated.find((calendar) => calendar.id === id) ?? null;
};

export const setCalendarVisible = (id, checked) => {
    if (id === 'main') return;
    const visibility = read(VISIBILITY_KEY, {});
    write(VISIBILITY_KEY, { ...visibility, [id]: checked });
    const calendars = read(CALENDARS_KEY, []);
    write(CALENDARS_KEY, calendars.map((calendar) =>
        calendar.id === id ? { ...calendar, checked } : calendar
    ));
};

export const deleteCalendar = (id) => {
    if (id === 'main' || id === 'holidays') return false;
    write(CALENDARS_KEY, read(CALENDARS_KEY, []).filter((calendar) => calendar.id !== id));
    write(EVENTS_KEY, read(EVENTS_KEY, getBaseEvents()).filter((event) => event.calendarId !== id));
    return true;
};

const getBaseEvents = () => SAMPLE_EVENTS.filter((event) => event.calendarId !== 'holidays');

export const getEvents = () => {
    const user = getCurrentUser();
    const region = user?.region ?? 'UA';
    const stored = read(EVENTS_KEY, null);
    const regularEvents = stored
        ? stored.filter((event) =>
            event.calendarId !== 'holidays' && !SAMPLE_HOLIDAY_IDS.has(event.id)
        )
        : getBaseEvents();
    const holidayEvents = getNationalHolidayEvents(region);
    return [...regularEvents, ...holidayEvents];
};

export const saveEvent = (event) => {
    if (event.calendarId === 'holidays') return event;
    const events = read(EVENTS_KEY, getBaseEvents());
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
    const events = read(EVENTS_KEY, getBaseEvents());
    if (events.some((event) => event.id === id && event.calendarId === 'holidays')) return false;
    write(EVENTS_KEY, events.filter((event) => event.id !== id));
    return true;
};
