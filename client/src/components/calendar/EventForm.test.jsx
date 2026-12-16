import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Person from '../Person';
import EventForm from './EventForm';
import InviteParticipants from './InviteParticipants';
import { addInvitees, createInitialEventForm, eventFormErrorsFromApi, getFormLocation, hasFormChanges, hasSamePeople, isShortArrangement, withDate, withEndDate, withEndTime, withStartTime } from './EventFormUtils';

const calendars = [{ id: 'main', name: 'Main', color: 'blue' }];
const renderForm = (category) => renderToStaticMarkup(
    <EventForm event={{ category }} calendars={calendars} />
);

describe('EventForm category fields', () => {
    it('lets choose the category and the calendar of a new event only', () => {
        const created = renderToStaticMarkup(<EventForm calendars={calendars} />);
        expect(created).toContain('Event category');
        expect(created).toContain('event-calendar');
        for (const category of ['arrangement', 'reminder', 'task']) {
            expect(renderForm(category)).not.toContain('Event category');
            expect(renderForm(category)).not.toContain('event-calendar');
        }
    });

    it('shows arrangement details and excludes reminder/task-only fields', () => {
        const markup = renderForm('arrangement');
        expect(markup).toContain('Start time');
        expect(markup).toContain('Location');
        expect(markup).not.toContain('Reminder time');
        expect(markup).not.toContain('Due date');
    });

    it('shows reminder fields only for reminders', () => {
        const markup = renderForm('reminder');
        expect(markup).toContain('Reminder time');
        expect(markup).toContain('Reminder details');
        expect(markup).not.toContain('Start time');
        expect(markup).not.toContain('Due date');
    });

    it('asks for no time of a reminder of the whole day', () => {
        const markup = renderToStaticMarkup(
            <EventForm event={{ category: 'reminder', isAllDay: true, reminderTime: '08:00' }} calendars={calendars} />
        );
        expect(markup).toContain('You will be reminded at 08:00');
        expect(markup).not.toContain('hh:mm');
    });

    it('shows the due date only for tasks', () => {
        const markup = renderForm('task');
        expect(markup).toContain('Due date');
        // It is marked in the card of the task, not in the form.
        expect(markup).not.toContain('Completed');
        expect(markup).not.toContain('Reminder time');
        expect(markup).not.toContain('Invite participants');
    });

    it('invites people only while the arrangement is being created', () => {
        expect(renderToStaticMarkup(<EventForm calendars={calendars} />)).toContain('Invite participants');
        expect(renderForm('arrangement')).not.toContain('Invite participants');
    });

    it('shows the name of a person with an account and the email of others', () => {
        const show = (person) => renderToStaticMarkup(<Person {...person} />);
        expect(show({ email: 'a@example.com', name: 'Ann Lee', avatar: 'leo' })).toMatch(/<img.*Ann Lee.*a@example\.com/);
        expect(show({ email: 'a@example.com' }).match(/a@example\.com/g)).toHaveLength(1);
    });

    it('lists the invited people with their answers', () => {
        const attendees = [{ email: 'anna@example.com', status: 'accepted' }];
        const markup = renderToStaticMarkup(
            <InviteParticipants attendees={attendees} email="" invitedEmails={['anna@example.com']} />
        );
        expect(markup).toContain('anna@example.com');
        expect(markup).toContain('accepted');
        expect(markup).toContain('Remove anna@example.com');
    });
});

describe('arrangement defaults', () => {
    it('defaults the end time to one hour after the supplied start', () => {
        expect(createInitialEventForm(null, { date: '2026-12-10', start: '09:30' }, calendars))
            .toMatchObject({ start: '09:30', end: '10:30', endDate: '2026-12-10' });
    });

    it('keeps the one-hour duration across midnight', () => {
        expect(createInitialEventForm(null, { date: '2026-12-10', start: '23:30' }, calendars))
            .toMatchObject({ end: '00:30', endDate: '2026-12-11' });
    });
});

describe('event color', () => {
    it('keeps the calendar color of an edited event as the default one', () => {
        expect(createInitialEventForm({ color: 'green', ownColor: '' }, {}, calendars).color).toBe('');
        expect(createInitialEventForm({ color: 'red', ownColor: 'red' }, {}, calendars).color).toBe('red');
    });
});

describe('arrangement location', () => {
    it('opens a saved link as an online arrangement and any other text as an address', () => {
        expect(createInitialEventForm({ location: 'https://zoom.us/j/1' }, {}, calendars))
            .toMatchObject({ isOnline: true, onlineLink: 'https://zoom.us/j/1', location: '' });
        expect(createInitialEventForm({ location: 'Room 1' }, {}, calendars))
            .toMatchObject({ isOnline: false, onlineLink: '', location: 'Room 1' });
        expect(createInitialEventForm(null, {}, calendars)).toMatchObject({ isOnline: false, location: '' });
    });

    it('saves only the field of the chosen format', () => {
        const form = { location: ' Room 1 ', onlineLink: 'zoom.us/j/1' };
        expect(getFormLocation({ ...form, isOnline: false })).toBe('Room 1');
        expect(getFormLocation({ ...form, isOnline: true })).toBe('https://zoom.us/j/1');
        expect(getFormLocation({ ...form, onlineLink: 'call', isOnline: true })).toBe(null);
    });
});

describe('arrangement time', () => {
    const form = { date: '2026-12-31', endDate: '2026-12-31', start: '14:00', end: '15:30' };

    it('keeps the end while it is after the new start', () => {
        expect(withStartTime(form, '13:00')).toEqual({ ...form, start: '13:00' });
        expect(withStartTime(form, '15:00')).toEqual({ ...form, start: '15:00' });
        const overnight = { ...form, start: '22:30', end: '00:30', endDate: '2027-01-01' };
        expect(withStartTime(overnight, '21:00')).toEqual({ ...overnight, start: '21:00' });
    });

    it('ends an hour after the start when there is no end or it is not after the start', () => {
        expect(withStartTime(form, '15:30')).toMatchObject({ end: '16:30', endDate: '2026-12-31' });
        expect(withStartTime(form, '23:30')).toMatchObject({ end: '00:30', endDate: '2027-01-01' });
        expect(withStartTime({ ...form, start: '', end: '' }, '14:00')).toMatchObject({ end: '15:00' });
        const overnight = { ...form, start: '22:30', end: '00:30', endDate: '2027-01-01' };
        expect(withStartTime(overnight, '08:00')).toMatchObject({ end: '09:00', endDate: '2026-12-31' });
    });

    it('puts an end before the start on the next day and brings it back', () => {
        const overnight = withEndTime({ ...form, start: '22:30' }, '00:30');
        expect(overnight).toMatchObject({ end: '00:30', endDate: '2027-01-01' });
        expect(withEndTime(overnight, '23:00')).toMatchObject({ end: '23:00', endDate: '2026-12-31' });
    });

    it('moves the end date with the date', () => {
        expect(withDate(form, '2027-01-05')).toMatchObject({ date: '2027-01-05', endDate: '2027-01-05' });
        expect(withDate({ ...form, endDate: '2027-01-01' }, '2026-12-10')).toMatchObject({ endDate: '2026-12-11' });
    });

    it('treats an arrangement past midnight as a long one when it is over the limit', () => {
        const overnight = { ...form, start: '22:30', end: '00:30', endDate: '2027-01-01' };
        expect([form, overnight, { ...overnight, end: '10:35' }, { ...overnight, endDate: '2027-01-02' }]
            .map(isShortArrangement)).toEqual([true, true, false, false]);
    });

    it('leaves an end date chosen by the user alone', () => {
        const long = { ...form, start: '10:00', end: '11:00', endDate: '2027-01-02' };
        expect(withEndTime(long, '09:00')).toEqual({ ...long, end: '09:00' });
        expect(withStartTime(long, '12:00')).toEqual({ ...long, start: '12:00' });
    });

    it('moves the end after the start when the end date returns to the same day', () => {
        const overnight = { ...form, start: '22:30', end: '00:30', endDate: '2027-01-01' };
        expect(withEndDate(overnight, '2026-12-31')).toMatchObject({ end: '23:30', endDate: '2026-12-31' });
        expect(withEndDate({ ...overnight, start: '23:30' }, '2026-12-31')).toMatchObject({ end: '23:59' });
        expect(withEndDate(form, '2027-01-02')).toEqual({ ...form, endDate: '2027-01-02' });
    });
});

describe('hasFormChanges', () => {
    const saved = createInitialEventForm({
        category: 'arrangement', title: 'Sync', description: 'Plan', date: '2026-12-10', endDate: '2026-12-10',
        start: '10:00', end: '11:00', location: 'Room 1',
    }, {}, calendars);
    const changed = (values) => hasFormChanges(saved, { ...saved, ...values });

    it('sees nothing to save in an untouched form, extra spaces or a change that was undone', () => {
        expect(changed({})).toBe(false);
        expect(changed({ title: ' Sync ' })).toBe(false);
        expect(changed({ reminderTime: '09:00', dueDate: '2026-12-11', completed: true })).toBe(false);
    });

    it('sees every field of an arrangement', () => {
        for (const values of [
            { title: 'Call' }, { description: '' }, { color: 'red' }, { date: '2026-12-09' }, { end: '11:30' },
            { location: 'Room 2' }, { isOnline: true }, { isOnline: true, onlineLink: 'not a link' },
        ]) expect(changed(values), JSON.stringify(values)).toBe(true);
    });

    it('sees the own fields of reminders and tasks', () => {
        const reminder = { ...saved, category: 'reminder', reminderTime: '09:00' };
        const task = { ...saved, category: 'task', dueDate: '2026-12-10' };
        expect(hasFormChanges(reminder, { ...reminder, reminderTime: '09:30' })).toBe(true);
        expect(hasFormChanges(reminder, { ...reminder, isAllDay: true })).toBe(true);
        expect(hasFormChanges(task, { ...task, dueDate: '2026-12-11' })).toBe(true);
        expect(hasFormChanges(task, { ...task, location: 'Room 2' })).toBe(false);
    });

    it('turns off saving of an untouched event but not of a new one', () => {
        expect(renderForm('arrangement')).toMatch(/event-form-submit" disabled/);
        expect(renderToStaticMarkup(<EventForm calendars={calendars} />)).not.toMatch(/event-form-submit" disabled/);
    });
});

describe('hasSamePeople', () => {
    it('compares only the emails, in any order', () => {
        const [a, b] = [{ email: 'a@example.com', status: 'accepted' }, { email: 'b@example.com', status: 'pending' }];
        expect(hasSamePeople([a, b], [b, { ...a, status: 'pending' }])).toBe(true);
        expect(hasSamePeople([a, b], [a])).toBe(false);
        expect(hasSamePeople([], [a])).toBe(false);
    });
});

describe('addInvitees', () => {
    const anna = { email: 'anna@example.com', status: 'accepted' };
    const add = (text) => addInvitees([anna], text, 'Me@example.com');

    it('adds one or several pasted emails once', () => {
        expect(add(' Bob@Example.com ').attendees).toEqual([anna, { email: 'bob@example.com', status: 'pending' }]);
        expect(add('bob@example.com, kate@example.com; bob@example.com').attendees.map(({ email }) => email))
            .toEqual(['anna@example.com', 'bob@example.com', 'kate@example.com']);
        expect(add('')).toEqual({ attendees: [anna], error: '' });
    });

    it('names the wrong email and adds nobody', () => {
        expect(add('bob@example.com, kate@')).toEqual({ attendees: [anna], error: '"kate@" is not a valid email address' });
        expect(add('ANNA@example.com')).toEqual({ attendees: [anna], error: 'anna@example.com is already invited' });
        expect(add('me@example.com')).toEqual({ attendees: [anna], error: 'You are already in this event' });
    });
});

describe('eventFormErrorsFromApi', () => {
    it('puts API field errors under the fields of the chosen category', () => {
        const apiErrors = { title: 'Title is required', start_at: 'Invalid date', description: 'Too long', extra: 'x' };

        expect(eventFormErrorsFromApi(apiErrors, 'arrangement'))
            .toEqual({ title: 'Title is required', start: 'Invalid date', description: 'Too long' });
        expect(eventFormErrorsFromApi(apiErrors, 'reminder'))
            .toEqual({ title: 'Title is required', reminderTime: 'Invalid date', description: 'Too long' });
        expect(eventFormErrorsFromApi({ end_at: 'Invalid date' }, 'task')).toEqual({ dueDate: 'Invalid date' });
        expect(eventFormErrorsFromApi({ attendees: 'Invalid email' })).toEqual({ inviteEmail: 'Invalid email' });
    });
});
