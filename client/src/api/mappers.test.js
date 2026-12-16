import { describe, expect, it } from 'vitest';
import {
    calendarFromApi,
    calendarToApi,
    colorNameToHex,
    eventFromApi,
    eventRangeToQuery,
    eventToCreatePayload,
    eventToUpdatePayload,
    hexToColorName,
    toApiDateTime,
} from './mappers';

const apiEvent = (overrides = {}) => ({
    id: '66aa00000000000000000001',
    calendar_id: '66aa00000000000000000010',
    creator: { id: '66aa00000000000000000100', name: 'Test User' },
    title: 'Team sync',
    description: 'Weekly',
    category: 'arrangement',
    start_at: toApiDateTime('2026-12-14', '10:00'),
    end_at: toApiDateTime('2026-12-14', '11:30'),
    is_all_day: false,
    color: '#3a6fd8',
    has_own_color: true,
    location: 'Room 1',
    reminders: [],
    attendees: [{ email: 'a@example.com', status: 'pending', user_id: null }],
    my_status: null,
    is_readonly: false,
    is_shared: false,
    share_url: null,
    source: 'user',
    ...overrides,
});

describe('colors', () => {
    it('maps palette colors both ways', () => {
        expect(colorNameToHex('blue')).toBe('#3a6fd8');
        expect(hexToColorName('#3A6FD8')).toBe('blue');
    });

    it('picks the closest palette color for other hex values', () => {
        expect(hexToColorName('#f00010')).toBe('red');
        expect(hexToColorName('#0b8043')).toBe('green');
    });

    it('falls back to blue for unknown values and keeps hex input', () => {
        expect(hexToColorName(null)).toBe('blue');
        expect(colorNameToHex('nope')).toBe('#3a6fd8');
        expect(colorNameToHex('#ABCDEF')).toBe('#abcdef');
    });
});

describe('calendars', () => {
    it('maps the main calendar', () => {
        expect(calendarFromApi({
            id: '66aa00000000000000000010',
            name: 'Test User',
            description: '',
            color: '#3a6fd8',
            type: 'main',
            role: 'owner',
            is_hidden: false,
            is_readonly: false,
            can_be_hidden: false,
            can_be_deleted: false,
        })).toMatchObject({
            id: '66aa00000000000000000010',
            type: 'main',
            role: 'owner',
            color: 'blue',
            checked: true,
            fixed: true,
            readonly: false,
            canBeHidden: false,
            canBeDeleted: false,
        });
    });

    it('treats a main calendar shared by another user as an ordinary shared calendar', () => {
        const calendar = { id: 'm', name: 'Main', color: '#3a70d8', type: 'main' };
        expect(calendarFromApi({ ...calendar, role: 'owner' })).toMatchObject({ type: 'main', fixed: true });
        expect(calendarFromApi({ ...calendar, role: 'editor' })).toMatchObject({ type: 'custom', fixed: false });
    });

    it('maps a shared calendar with members and the holidays calendar', () => {
        const shared = calendarFromApi({
            id: '66aa00000000000000000011',
            name: 'Team',
            description: 'Work',
            color: '#83b366',
            type: 'regular',
            role: 'viewer',
            is_hidden: true,
            is_readonly: true,
            can_be_hidden: true,
            can_be_deleted: false,
            members: [{
                user_id: '66aa00000000000000000100',
                username: 'ada_123',
                first_name: 'Ada',
                last_name: 'Lovelace',
                email: 'ada@example.com',
                role: 'owner',
            }],
            pending_invites: [],
        });
        expect(shared).toMatchObject({ type: 'custom', checked: false, readonly: true, fixed: false, color: 'green' });
        expect(shared.members).toEqual([{
            userId: '66aa00000000000000000100',
            login: 'ada_123',
            name: 'Ada Lovelace',
            email: 'ada@example.com',
            role: 'owner',
        }]);

        expect(calendarFromApi({
            id: 'holidays', name: 'Holidays', color: '#0b8043', type: 'holidays', is_readonly: true, is_hidden: false,
        })).toMatchObject({ id: 'holidays', type: 'holidays', fixed: true, readonly: true, role: 'subscriber' });
    });

    it('builds a calendar payload with a hex color', () => {
        expect(calendarToApi({ name: ' Team ', description: ' Work ', color: 'red' }))
            .toEqual({ name: 'Team', description: 'Work', color: '#f3000e' });
        expect(calendarToApi({ color: 'green' })).toEqual({ color: '#83b366' });
    });
});

describe('events from the API', () => {
    it('tells the own color of an event from the color of its calendar', () => {
        expect(eventFromApi(apiEvent({ color: '#83b366' }))).toMatchObject({ color: 'green', ownColor: 'green' });
        expect(eventFromApi(apiEvent({ color: '#83b366', has_own_color: false })))
            .toMatchObject({ color: 'green', ownColor: '' });
    });

    it('maps a timed arrangement to local date and time', () => {
        expect(eventFromApi(apiEvent())).toMatchObject({
            id: '66aa00000000000000000001',
            calendarId: '66aa00000000000000000010',
            category: 'arrangement',
            date: '2026-12-14',
            endDate: '2026-12-14',
            start: '10:00',
            end: '11:30',
            isAllDay: false,
            color: 'blue',
            location: 'Room 1',
            owner: '66aa00000000000000000100',
            ownerName: 'Test User',
            attendees: [{ email: 'a@example.com', status: 'pending', userId: null }],
        });
    });

    it('uses the UTC date part of all-day events, including several days', () => {
        expect(eventFromApi(apiEvent({
            is_all_day: true,
            start_at: '2026-11-16T00:00:00.000Z',
            end_at: '2026-11-18T23:59:59.999Z',
        }))).toMatchObject({ date: '2026-11-16', endDate: '2026-11-18', start: '', end: '', isAllDay: true });
    });

    it('maps a reminder to its own time and text', () => {
        const moment = toApiDateTime('2026-12-14', '09:15');
        expect(eventFromApi(apiEvent({
            category: 'reminder', start_at: moment, end_at: moment, description: 'Call mom',
        }))).toMatchObject({
            category: 'reminder', start: '', end: '', reminderTime: '09:15', description: 'Call mom',
        });
    });

    it('maps a task to its due date and completion', () => {
        expect(eventFromApi(apiEvent({
            category: 'task',
            is_all_day: true,
            start_at: '2026-12-20T00:00:00.000Z',
            end_at: '2026-12-20T23:59:59.999Z',
            is_completed: true,
        }))).toMatchObject({ category: 'task', dueDate: '2026-12-20', completed: true, start: '' });
    });

    it('shows holidays as readonly all-day reminders in their calendar', () => {
        expect(eventFromApi(apiEvent({
            id: 'holiday:UA:2026-12-25',
            calendar_id: 'holidays',
            creator: null,
            category: 'holiday',
            is_all_day: true,
            start_at: '2026-12-25T00:00:00.000Z',
            end_at: '2026-12-25T23:59:59.999Z',
            is_readonly: true,
            source: 'holidays',
            attendees: undefined,
        }))).toMatchObject({
            calendarId: 'holidays', category: 'reminder', isAllDay: true, readonly: true, date: '2026-12-25', owner: null, attendees: [],
        });
    });
});

describe('events to the API', () => {
    const arrangement = {
        title: ' Team sync ',
        description: ' Weekly ',
        category: 'arrangement',
        date: '2026-12-14',
        endDate: '2026-12-14',
        start: '10:00',
        end: '11:30',
        calendarId: '66aa00000000000000000010',
        location: ' Room 1 ',
        attendees: [{ email: 'a@example.com' }, { email: 'b@example.com' }],
        color: 'red',
    };

    it('creates a timed arrangement with attendees', () => {
        expect(eventToCreatePayload(arrangement)).toEqual({
            title: 'Team sync',
            description: 'Weekly',
            category: 'arrangement',
            calendar_id: '66aa00000000000000000010',
            color: '#f3000e',
            location: 'Room 1',
            is_all_day: false,
            start_at: toApiDateTime('2026-12-14', '10:00'),
            end_at: toApiDateTime('2026-12-14', '11:30'),
            attendees: ['a@example.com', 'b@example.com'],
        });
    });

    it('round-trips a timed arrangement', () => {
        const payload = eventToCreatePayload(arrangement);
        expect(eventFromApi(apiEvent({ start_at: payload.start_at, end_at: payload.end_at })))
            .toMatchObject({ date: '2026-12-14', start: '10:00', end: '11:30' });
    });

    it('sends an arrangement without times as an all-day event', () => {
        expect(eventToCreatePayload({ ...arrangement, start: '', end: '', endDate: '2026-12-16', attendees: [] }))
            .toMatchObject({ is_all_day: true, start_at: '2026-12-14', end_at: '2026-12-16' });
    });

    it('sends a reminder as a moment and a task as an all-day due date', () => {
        expect(eventToCreatePayload({
            title: 'Call', category: 'reminder', date: '2026-12-14', reminderTime: '09:15',
            description: ' Call mom ', calendarId: 'main', attendees: [{ email: 'x@example.com' }],
        })).toMatchObject({
            category: 'reminder',
            description: 'Call mom',
            is_all_day: false,
            start_at: toApiDateTime('2026-12-14', '09:15'),
            end_at: toApiDateTime('2026-12-14', '09:15'),
        });

        const task = { title: 'Report', category: 'task', date: '2026-12-14', dueDate: '2026-12-20', completed: true };
        expect(eventToCreatePayload(task)).toMatchObject({ category: 'task', is_all_day: true, start_at: '2026-12-20' });
        expect(eventToCreatePayload(task)).not.toHaveProperty('is_completed');
        expect(eventToUpdatePayload(task)).toMatchObject({ is_completed: true });
    });

    it('lets an update fall back to the calendar color and never targets the holidays calendar', () => {
        const payload = eventToUpdatePayload({ ...arrangement, color: '', calendarId: 'holidays' });
        expect(payload.color).toBeNull();
        expect(payload).not.toHaveProperty('calendar_id');
        expect(payload).not.toHaveProperty('attendees');
        expect(payload).not.toHaveProperty('category');
        expect(eventToCreatePayload({ ...arrangement, color: '' })).not.toHaveProperty('color');
    });
});

describe('event range query', () => {
    it('sends whole local days as exact moments', () => {
        const query = eventRangeToQuery({
            from: new Date(2026, 11, 13, 15, 0),
            to: new Date(2026, 11, 19),
            calendarIds: ['66aa00000000000000000010', 'holidays'],
            categories: ['arrangement', 'task'],
        });
        expect(query).toEqual({
            from: new Date(2026, 11, 13).toISOString(),
            to: new Date(2026, 11, 19, 23, 59, 59, 999).toISOString(),
            calendars: '66aa00000000000000000010,holidays',
            categories: 'arrangement,task',
        });
    });
});
