import { addDays, getDaysLeft, toKey } from '../../utils/date';
import { isOnlineLink, normalizeOnlineLink } from '../../utils/onlineLink';
import { fromKey } from './dateInputUtils';
import { getDuration, isEndAllowed, toMinutes, toTime } from './timeInputUtils';

const DEFAULT_MINUTES = 60;
const LAST_MINUTE = 24 * 60 - 1;

const moveDay = (date, days) => (date ? toKey(addDays(fromKey(date), days)) : date);

function endAfter(date, start, minutes) {
    const end = toMinutes(start) + minutes;
    return { end: toTime(end), endDate: moveDay(date, Math.floor(end / (24 * 60))) };
}

// An arrangement within one day or past midnight: its end date follows from the end time.
// With any other end date, chosen by the user, the end time can be anything and the date stays.
export const isShortArrangement = (form) => form.endDate === form.date
    || (form.endDate === moveDay(form.date, 1) && form.end < form.start && isEndAllowed(form.start, form.end));

// The end date moves with the start date, so the arrangement keeps its length in days.
export function withDate(form, date) {
    const days = form.date && form.endDate ? getDaysLeft(fromKey(form.date), fromKey(form.endDate)) : 0;
    return { ...form, date, endDate: moveDay(date, days) };
}

// Back on the day of the start, an end that is not after the start moves after it.
export function withEndDate(form, endDate) {
    if (endDate !== form.date || !form.start || !form.end || form.end > form.start) return { ...form, endDate };
    const end = Math.min(toMinutes(form.start) + DEFAULT_MINUTES, LAST_MINUTE);
    return { ...form, endDate, end: toTime(end) };
}

// The end stays as it is while it is after the new start. Otherwise the arrangement lasts an hour.
export function withStartTime(form, start) {
    if (!start) return { ...form, start };
    const isEndValid = form.endDate === form.date
        ? form.end > start
        : !isShortArrangement(form) || (form.end < start && isEndAllowed(start, form.end));
    if (form.end && isEndValid) return { ...form, start };
    return { ...form, start, ...endAfter(form.date, start, DEFAULT_MINUTES) };
}

// An end time earlier than the start belongs to the next day.
export function withEndTime(form, end) {
    if (!end || !form.start || !isShortArrangement(form)) return { ...form, end };
    return { ...form, ...endAfter(form.date, form.start, getDuration(form.start, end)) };
}

// The location to save: the address, or the link of an online arrangement (null when it is not a link).
export const getFormLocation = (form) =>
    (form.isOnline ? normalizeOnlineLink(form.onlineLink) : form.location.trim());

// What the form would save, in a comparable shape: only the fields of the category, without extra spaces.
const getFormValues = (form) => {
    const common = [form.title.trim(), form.description.trim(), form.color];
    if (form.category === 'reminder') return [...common, form.date, form.isAllDay || form.reminderTime];
    if (form.category === 'task') return [...common, form.dueDate];
    return [
        ...common, form.date, form.start, form.endDate, form.end,
        // A wrong link counts too: saving names the mistake.
        getFormLocation(form) || (form.isOnline ? form.onlineLink.trim() : ''),
    ];
};

export const hasFormChanges = (initial, form) =>
    JSON.stringify(getFormValues(initial)) !== JSON.stringify(getFormValues(form));

const toSortedEmails = (attendees) => attendees.map(({ email }) => email).sort().join('\n');

// The same people in any order; their answers do not matter.
export const hasSamePeople = (before, after) => toSortedEmails(before) === toSortedEmails(after);

// Adds the typed emails (one, or several pasted ones) to the people of the arrangement.
export function addInvitees(attendees, text, ownEmail = '') {
    const emails = [...new Set(text.toLowerCase().split(/[\s,;]+/).filter(Boolean))];
    for (const email of emails) {
        if (!/^\S+@\S+\.\S+$/.test(email)) return { attendees, error: `"${email}" is not a valid email address` };
        if (email === ownEmail.trim().toLowerCase()) return { attendees, error: 'You are already in this event' };
        if (attendees.some((attendee) => attendee.email === email)) {
            return { attendees, error: `${email} is already invited` };
        }
    }
    return { attendees: [...attendees, ...emails.map((email) => ({ email, status: 'pending' }))], error: '' };
}

const API_FIELDS = {
    title: 'title',
    description: 'description',
    location: 'location',
    calendar_id: 'calendarId',
    start_at: 'start',
    end_at: 'end',
    attendees: 'inviteEmail',
    emails: 'inviteEmail',
};
// Reminders and tasks keep the same API fields in other form fields.
const CATEGORY_FIELDS = {
    reminder: { start: 'reminderTime', end: 'reminderTime' },
    task: { start: 'dueDate', end: 'dueDate' },
};

// API field errors ({ start_at: '...' }) -> errors of the event form fields of this category.
export function eventFormErrorsFromApi(fieldErrors = {}, category = 'arrangement') {
    const result = {};
    for (const [apiField, message] of Object.entries(fieldErrors)) {
        const field = API_FIELDS[apiField];
        if (!field) continue;
        const formField = CATEGORY_FIELDS[category]?.[field] ?? field;
        result[formField] ??= message;
    }
    return result;
}

export function createInitialEventForm(event = null, defaults = {}, calendars = []) {
    const editableCalendars = calendars.filter((calendar) =>
        calendar.checked !== false && calendar.readonly !== true
    );
    // New events go to the main calendar unless another one is chosen.
    const fallbackCalendar = editableCalendars.find((calendar) => calendar.type === 'main')
        ?? editableCalendars[0];
    const initialCategory = event?.category ?? defaults.category ?? 'arrangement';
    const initialStart = event?.start ?? defaults.start ?? '';
    const initialDate = event?.date ?? defaults.date ?? '';
    const defaultArrangementEnd = initialCategory === 'arrangement' && !(event?.end ?? defaults.end)
        && initialStart
        ? endAfter(initialDate, initialStart, DEFAULT_MINUTES)
        : null;
    return {
        title: event?.title ?? '',
        description: event?.description ?? '',
        date: initialDate,
        endDate: event?.endDate ?? defaultArrangementEnd?.endDate ?? initialDate,
        start: initialStart,
        end: event?.end ?? defaults.end ?? defaultArrangementEnd?.end ?? '',
        category: initialCategory,
        calendarId: event?.calendarId ?? defaults.calendarId ?? fallbackCalendar?.id ?? '',
        // One API field, two form fields: switching the format keeps what was typed in the other one.
        isOnline: isOnlineLink(event?.location),
        location: isOnlineLink(event?.location) ? '' : event?.location ?? '',
        onlineLink: isOnlineLink(event?.location) ? event.location : '',
        attendees: [],
        inviteEmail: '',
        isAllDay: event?.isAllDay ?? false,
        reminderTime: event?.reminderTime ?? defaults.start ?? '',
        dueDate: event?.dueDate ?? event?.date ?? defaults.date ?? '',
        color: event?.ownColor ?? '',
    };
}
