import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EventForm from './EventForm';
import { createInitialEventForm, eventFormErrorsFromApi } from './EventFormUtils';

const calendars = [{ id: 'main', name: 'Main', color: 'blue' }];
const renderForm = (category) => renderToStaticMarkup(
    <EventForm event={{ category }} calendars={calendars} />
);

describe('EventForm category fields', () => {
    it('shows meeting details and excludes reminder/task-only fields', () => {
        const markup = renderForm('meeting');
        expect(markup).toContain('Start time');
        expect(markup).toContain('Invite participants');
        expect(markup).toContain('Location');
        expect(markup).not.toContain('Reminder text');
        expect(markup).not.toContain('Due date');
    });

    it('shows reminder fields only for reminders', () => {
        const markup = renderForm('reminder');
        expect(markup).toContain('Reminder time');
        expect(markup).toContain('Reminder text');
        expect(markup).not.toContain('Start time');
        expect(markup).not.toContain('Due date');
    });

    it('shows due date and completion only for tasks', () => {
        const markup = renderForm('task');
        expect(markup).toContain('Due date');
        expect(markup).toContain('Completed');
        expect(markup).not.toContain('Reminder time');
        expect(markup).not.toContain('Invite participants');
    });
});

describe('meeting defaults', () => {
    it('defaults the end time to one hour after the supplied start', () => {
        expect(createInitialEventForm(null, { date: '2026-12-10', start: '09:30' }, calendars))
            .toMatchObject({ start: '09:30', end: '10:30', endDate: '2026-12-10' });
    });

    it('keeps the one-hour duration across midnight', () => {
        expect(createInitialEventForm(null, { date: '2026-12-10', start: '23:30' }, calendars))
            .toMatchObject({ end: '00:30', endDate: '2026-12-11' });
    });
});

describe('eventFormErrorsFromApi', () => {
    it('puts API field errors under the fields of the chosen category', () => {
        const apiErrors = { title: 'Title is required', start_at: 'Invalid date', description: 'Too long', extra: 'x' };

        expect(eventFormErrorsFromApi(apiErrors, 'meeting'))
            .toEqual({ title: 'Title is required', start: 'Invalid date', description: 'Too long' });
        expect(eventFormErrorsFromApi(apiErrors, 'reminder'))
            .toEqual({ title: 'Title is required', reminderTime: 'Invalid date', reminderText: 'Too long' });
        expect(eventFormErrorsFromApi({ end_at: 'Invalid date' }, 'task')).toEqual({ dueDate: 'Invalid date' });
        expect(eventFormErrorsFromApi({ attendees: 'Invalid email' })).toEqual({ inviteEmail: 'Invalid email' });
    });
});
