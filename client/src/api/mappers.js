// Conversion between the API format (snake_case, UTC ISO dates, #rrggbb colors)
// and the format the calendar UI works with (camelCase, local dates and "HH:MM" times, named colors).
import { EVENT_COLORS } from '../utils/eventColors';
import { ALL_DAY_REMINDER_TIME } from '../utils/eventPeriod';

const DEFAULT_COLOR = 'blue';

const CALENDAR_TYPE_FROM_API = { main: 'main', regular: 'custom', holidays: 'holidays' };

const pad = (value) => String(value).padStart(2, '0');

const hexToRgb = (hex) => {
    const match = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
    if (!match) return null;
    const value = Number.parseInt(match[1], 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

// Named UI color closest to an API color; exact matches win.
export function hexToColorName(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return DEFAULT_COLOR;
    let best = DEFAULT_COLOR;
    let bestDistance = Infinity;
    for (const [name, { bg }] of Object.entries(EVENT_COLORS)) {
        const [r, g, b] = hexToRgb(bg);
        const distance = (r - rgb[0]) ** 2 + (g - rgb[1]) ** 2 + (b - rgb[2]) ** 2;
        if (distance < bestDistance) {
            best = name;
            bestDistance = distance;
        }
    }
    return best;
}

export function colorNameToHex(name) {
    if (/^#[0-9a-f]{6}$/i.test(name ?? '')) return name.toLowerCase();
    return (EVENT_COLORS[name] ?? EVENT_COLORS[DEFAULT_COLOR]).bg.toLowerCase();
}

// "2026-12-24" in the local time zone.
const toLocalDateKey = (date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const toLocalTime = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

// All-day events are stored from 00:00Z of the first day to 23:59:59.999Z of the last one:
// their UTC date part is the calendar date.
const toUtcDateKey = (date) => date.toISOString().slice(0, 10);

// Local date + "HH:MM" -> UTC ISO string for the API.
export const toApiDateTime = (dateKey, time) => new Date(`${dateKey}T${time}:00`).toISOString();

export function calendarFromApi(calendar) {
    let type = CALENDAR_TYPE_FROM_API[calendar.type] ?? 'custom';
    const isHolidays = type === 'holidays';
    // The main calendar is special only for its owner, for others it is an ordinary shared calendar.
    if (type === 'main' && calendar.role !== 'owner') type = 'custom';
    return {
        id: String(calendar.id),
        name: calendar.name,
        description: calendar.description ?? '',
        color: hexToColorName(calendar.color),
        colorHex: calendar.color ?? null,
        type,
        role: isHolidays ? 'subscriber' : calendar.role,
        checked: calendar.is_hidden !== true,
        fixed: type === 'main' || isHolidays,
        readonly: isHolidays || calendar.is_readonly === true,
        region: calendar.region ?? null,
        canBeHidden: calendar.can_be_hidden !== false,
        canBeDeleted: calendar.can_be_deleted === true,
        members: (calendar.members ?? []).map((member) => ({
            userId: String(member.user_id),
            login: member.username,
            name: [member.first_name, member.last_name].filter(Boolean).join(' '),
            email: member.email,
            role: member.role,
        })),
        pendingInvites: (calendar.pending_invites ?? []).map((invite) => ({
            email: invite.email,
            role: invite.role,
            createdAt: invite.created_at,
        })),
    };
}

export function calendarToApi({ name, description, color }) {
    const payload = {};
    if (name !== undefined) payload.name = name.trim();
    if (description !== undefined) payload.description = description.trim();
    if (color !== undefined) payload.color = colorNameToHex(color);
    return payload;
}

// Every category has its own times; the empty ones are the fields of the others.
const NO_TIMES = { start: '', end: '', reminderTime: '', dueDate: '' };

function timesFromApi(event) {
    const start = new Date(event.start_at);
    // Whole days are kept as UTC days, everything else as exact moments.
    const day = toUtcDateKey(start);
    if (event.category === 'holiday') return { ...NO_TIMES, date: day, endDate: day };
    if (event.category === 'task') return { ...NO_TIMES, date: day, endDate: day, dueDate: day };

    const date = toLocalDateKey(start);
    if (event.category === 'reminder') return { ...NO_TIMES, date, endDate: date, reminderTime: toLocalTime(start) };

    const end = new Date(event.end_at);
    return { ...NO_TIMES, date, endDate: toLocalDateKey(end), start: toLocalTime(start), end: toLocalTime(end) };
}

export function eventFromApi(event) {
    return {
        id: String(event.id),
        calendarId: String(event.calendar_id),
        title: event.title,
        description: event.description ?? '',
        // National holidays are shown and filtered as reminders of the whole day.
        category: event.category === 'holiday' ? 'reminder' : event.category,
        ...timesFromApi(event),
        color: hexToColorName(event.color),
        colorHex: event.color ?? null,
        // Empty when the event takes the color of its calendar: the form keeps it so.
        ownColor: event.has_own_color ? hexToColorName(event.color) : '',
        location: event.location ?? '',
        attendees: (event.attendees ?? []).map((attendee) => ({
            email: attendee.email,
            status: attendee.status,
            userId: attendee.user_id ? String(attendee.user_id) : null,
            name: attendee.name ?? '',
            avatar: attendee.avatar ?? null,
        })),
        myStatus: event.my_status ?? null,
        readonly: Boolean(event.is_readonly),
        owner: event.creator?.id ? String(event.creator.id) : null,
        ownerName: event.creator?.name ?? null,
        ownerAvatar: event.creator?.avatar ?? null,
        isShared: Boolean(event.is_shared),
        shareUrl: event.share_url ?? null,
        source: event.source ?? 'user',
        isAllDay: Boolean(event.is_all_day),
        completed: Boolean(event.is_completed),
    };
}

// The fields only this category has, from the event form. The API refuses the ones of another category.
const CATEGORY_FIELDS_TO_API = {
    arrangement: (event) => ({
        location: (event.location ?? '').trim(),
        start_at: toApiDateTime(event.date, event.start),
        end_at: toApiDateTime(event.endDate, event.end),
    }),
    reminder: (event) => ({
        start_at: toApiDateTime(event.date, event.isAllDay ? ALL_DAY_REMINDER_TIME : event.reminderTime),
        is_all_day: Boolean(event.isAllDay),
    }),
    task: (event) => ({ start_at: event.dueDate }),
};

// Fields shared by create and update.
function eventFieldsToApi(event) {
    const payload = {
        title: event.title.trim(),
        description: (event.description ?? '').trim(),
        color: event.color ? colorNameToHex(event.color) : null,
        ...CATEGORY_FIELDS_TO_API[event.category](event),
    };
    if (event.calendarId && event.calendarId !== 'holidays') payload.calendar_id = event.calendarId;
    return payload;
}

// Body of POST /events. Invitations go with arrangements only.
export function eventToCreatePayload(event) {
    const payload = { ...eventFieldsToApi(event), category: event.category };
    if (payload.color === null) delete payload.color;
    if (event.category === 'arrangement' && event.attendees?.length) {
        payload.attendees = event.attendees.map(({ email }) => email);
    }
    return payload;
}

// Body of PATCH /events/:id. The category of a saved event never changes.
export function eventToUpdatePayload(event) {
    const payload = eventFieldsToApi(event);
    if (event.category === 'task') payload.is_completed = Boolean(event.completed);
    return payload;
}

// Query of GET /events for a visible range of local days, both included.
// Local midnights are sent as exact moments: plain dates would be read as UTC days by the API.
export function eventRangeToQuery({ from, to, calendarIds, categories }) {
    const query = {};
    if (from) {
        query.from = new Date(from.getFullYear(), from.getMonth(), from.getDate()).toISOString();
    }
    if (to) {
        query.to = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999).toISOString();
    }
    if (calendarIds) query.calendars = calendarIds.join(',');
    if (categories) query.categories = categories.join(',');
    return query;
}
