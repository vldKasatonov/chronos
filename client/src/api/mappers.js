// Conversion between the API format (snake_case, UTC ISO dates, #rrggbb colors)
// and the format the calendar UI works with (camelCase, local dates and "HH:MM" times, named colors).
import { EVENT_COLORS } from '../utils/eventColors';

const DEFAULT_COLOR = 'blue';

// The UI still calls arrangements "meetings"; the API name is "arrangement".
// National holidays are shown as all-day reminders.
const CATEGORY_FROM_API = { holiday: 'reminder', arrangement: 'meeting' };
const CATEGORY_TO_API = { meeting: 'arrangement' };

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

export function eventFromApi(event) {
    const start = new Date(event.start_at);
    const end = new Date(event.end_at);
    const category = CATEGORY_FROM_API[event.category] ?? event.category;
    const isAllDay = Boolean(event.is_all_day);

    const date = isAllDay ? toUtcDateKey(start) : toLocalDateKey(start);
    const endDate = isAllDay ? toUtcDateKey(end) : toLocalDateKey(end);
    const startTime = isAllDay ? '' : toLocalTime(start);
    const endTime = isAllDay ? '' : toLocalTime(end);

    const mapped = {
        id: String(event.id),
        calendarId: String(event.calendar_id),
        title: event.title,
        description: event.description ?? '',
        category,
        date,
        endDate,
        start: startTime,
        end: endTime,
        isAllDay,
        color: hexToColorName(event.color),
        colorHex: event.color ?? null,
        // Empty when the event takes the color of its calendar: the form keeps it so.
        ownColor: event.has_own_color ? hexToColorName(event.color) : '',
        location: event.location ?? '',
        reminders: event.reminders ?? [],
        attendees: (event.attendees ?? []).map((attendee) => ({
            email: attendee.email,
            status: attendee.status,
            userId: attendee.user_id ? String(attendee.user_id) : null,
        })),
        myStatus: event.my_status ?? null,
        readonly: Boolean(event.is_readonly),
        owner: event.creator?.id ? String(event.creator.id) : null,
        ownerName: event.creator?.name ?? null,
        isShared: Boolean(event.is_shared),
        shareUrl: event.share_url ?? null,
        source: event.source ?? 'user',
        completed: Boolean(event.is_completed),
    };

    // A reminder is a moment: the UI shows it by its own time, not as a block in the day grid.
    if (event.category === 'reminder') {
        return {
            ...mapped,
            start: '',
            end: '',
            reminderTime: startTime,
        };
    }
    // A task has a due date only.
    if (category === 'task') {
        return { ...mapped, start: '', end: '', dueDate: date };
    }
    return mapped;
}

// Fields shared by create and update, from the UI event (or the event form).
function eventFieldsToApi(event) {
    const category = event.category ?? 'meeting';
    const payload = {
        title: event.title.trim(),
        category: CATEGORY_TO_API[category] ?? category,
        color: event.color ? colorNameToHex(event.color) : null,
    };
    if (event.calendarId && event.calendarId !== 'holidays') payload.calendar_id = event.calendarId;

    if (category === 'reminder') {
        const moment = toApiDateTime(event.date, event.reminderTime);
        return {
            ...payload,
            description: (event.description ?? '').trim(),
            location: '',
            is_all_day: false,
            start_at: moment,
            end_at: moment,
        };
    }

    if (category === 'task') {
        const dueDate = event.dueDate || event.date;
        return {
            ...payload,
            description: (event.description ?? '').trim(),
            location: '',
            is_all_day: true,
            start_at: dueDate,
            end_at: dueDate,
        };
    }

    const endDate = event.endDate || event.date;
    const timed = Boolean(event.start && event.end);
    return {
        ...payload,
        description: (event.description ?? '').trim(),
        location: (event.location ?? '').trim(),
        is_all_day: !timed,
        start_at: timed ? toApiDateTime(event.date, event.start) : event.date,
        end_at: timed ? toApiDateTime(endDate, event.end) : endDate,
    };
}

// Body of POST /events. Invitations go with arrangements only.
export function eventToCreatePayload(event) {
    const payload = eventFieldsToApi(event);
    if (payload.color === null) delete payload.color;
    const attendees = (event.category ?? 'meeting') === 'meeting' ? (event.attendees ?? []).map(({ email }) => email) : [];
    if (attendees.length) payload.attendees = attendees;
    return payload;
}

// Body of PATCH /events/:id. The category of a saved event never changes.
export function eventToUpdatePayload(event) {
    const payload = eventFieldsToApi(event);
    delete payload.category;
    if ((event.category ?? 'meeting') === 'task') payload.is_completed = Boolean(event.completed);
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
    if (categories) query.categories = categories.map((category) => CATEGORY_TO_API[category] ?? category).join(',');
    return query;
}
