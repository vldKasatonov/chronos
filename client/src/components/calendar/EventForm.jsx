import { useEffect, useRef, useState } from 'react';
import { EVENT_COLORS } from '../../utils/eventColors';
import { getCurrentUser } from '../../api/auth';
import { getFieldErrors } from '../../api/errors';
import { FIELD_LIMITS } from '../../utils/fieldLimits';
import {
    addInvitees, createInitialEventForm, eventFormErrorsFromApi, getFormLocation, isShortArrangement,
    withDate, withEndDate, withEndTime, withStartTime,
} from './EventFormUtils';
import { ALL_DAY_REMINDER_TIME } from '../../utils/eventPeriod';
import SearchSelect from '../SearchSelect';
import DateInput from './DateInput';
import InviteParticipants from './InviteParticipants';
import TimeInput from './TimeInput';
import './EventForm.css';

const ARRANGEMENT_FORMATS = [
    { label: 'Offline', isOnline: false },
    { label: 'Online', isOnline: true },
];

const REMINDER_KINDS = [
    { label: 'Specific time', isAllDay: false },
    { label: 'No specific time', isAllDay: true },
];

const END_ERROR = 'End time must be after the start time';
const END_DATE_ERROR = 'End date cannot be before the start date';

const DESCRIPTION_PLACEHOLDERS = {
    arrangement: 'Arrangement details',
    reminder: 'Reminder details',
    task: 'Task details',
};

const CATEGORY_LABELS = {
    arrangement: 'Arrangement',
    reminder: 'Reminder',
    task: 'Task',
};

export default function EventForm({
    event = null,
    defaults = {},
    calendars = [],
    onSubmit,
    submitLabel,
    compact = false,
}) {
    const titleRef = useRef(null);
    const editableCalendars = calendars.filter((calendar) =>
        calendar.checked !== false && calendar.readonly !== true
    );
    const [form, setForm] = useState(() => createInitialEventForm(event, defaults, calendars));
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        titleRef.current?.focus();
    }, []);

    const selectedCalendar = calendars.find((calendar) => calendar.id === form.calendarId);
    // The calendar of the event stays in the list even when it is hidden in the sidebar.
    const calendarOptions = calendars
        .filter((calendar) => editableCalendars.includes(calendar) || calendar === selectedCalendar)
        .map((calendar) => ({
            value: calendar.id,
            label: `${calendar.name}${['editor', 'viewer'].includes(calendar.role) ? ' (shared)' : ''}`,
        }));

    const change = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
    };

    const changeDate = (date) => {
        setForm((current) => withDate(current, date));
        setErrors((current) => ({ ...current, date: undefined, endDate: undefined, end: undefined }));
    };

    const changeEndDate = (endDate) => {
        setForm((current) => withEndDate(current, endDate));
        setErrors((current) => ({ ...current, endDate: undefined, end: undefined }));
    };

    const changeStart = (start) => {
        setForm((current) => withStartTime(current, start));
        setErrors((current) => ({ ...current, start: undefined, end: undefined }));
    };

    const changeLocation = (values) => {
        setForm((current) => ({ ...current, ...values }));
        setErrors((current) => ({ ...current, location: undefined }));
    };

    const changeEnd = (end) => {
        setForm((current) => withEndTime(current, end));
        setErrors((current) => ({ ...current, end: undefined }));
    };

    // The people of the arrangement together with the email that is typed but not added yet.
    const withTypedInvitees = () => addInvitees(form.attendees, form.inviteEmail, getCurrentUser()?.email);

    const invite = () => {
        const { attendees, error } = withTypedInvitees();
        const message = form.inviteEmail.trim() ? error : 'Enter an email address';
        if (!message) setForm((current) => ({ ...current, attendees, inviteEmail: '' }));
        setErrors((current) => ({ ...current, inviteEmail: message || undefined }));
    };

    const validate = () => {
        const nextErrors = {};
        if (!form.title.trim()) nextErrors.title = 'Enter a name';
        if (!form.date) nextErrors.date = 'Select a date';
        if (!form.calendarId) nextErrors.calendarId = 'Choose a calendar';
        if (form.category === 'arrangement') {
            if (!form.start) nextErrors.start = 'Select a start time';
            if (!form.endDate) nextErrors.endDate = 'Select a date';
            else if (form.endDate < form.date) nextErrors.endDate = END_DATE_ERROR;
            if (!form.end) nextErrors.end = 'Select an end time';
            if (form.start && form.end && form.endDate === form.date && form.end <= form.start) {
                nextErrors.end = END_ERROR;
            }
            if (form.isOnline && !getFormLocation(form)) {
                nextErrors.location = form.onlineLink.trim() ? 'Enter a valid link' : 'Paste the link';
            }
            const { error } = withTypedInvitees();
            if (error) nextErrors.inviteEmail = error;
        }
        if (form.category === 'reminder') {
            if (!form.isAllDay && !form.reminderTime) nextErrors.reminderTime = 'Select a reminder time';
        }
        if (form.category === 'task' && !form.dueDate) {
            nextErrors.dueDate = 'Select a due date';
        }
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    // A rejected onSubmit (request error, shown as a toast) leaves the form open for another try.
    const submit = async (submitEvent) => {
        submitEvent.preventDefault();
        if (saving || !validate()) return;
        setSaving(true);
        try {
            await onSubmit({
                ...event,
                ...form,
                title: form.title.trim(),
                description: form.description.trim(),
                location: form.category === 'arrangement' ? getFormLocation(form) : '',
                attendees: withTypedInvitees().attendees,
                // Empty means "use the calendar color", which follows later changes of the calendar.
                color: form.color,
            });
        } catch (error) {
            // Validation errors of the API go under their fields; the toast shows the rest.
            setErrors((current) => ({ ...current, ...eventFormErrorsFromApi(getFieldErrors(error), form.category) }));
            setSaving(false);
        }
    };

    const descriptionField = (
        <label className="event-form-field">
            <span>Description</span>
            <textarea value={form.description}
                onChange={(event) => change('description', event.target.value)}
                rows="3" maxLength={FIELD_LIMITS.eventDescription}
                aria-invalid={Boolean(errors.description)} placeholder={DESCRIPTION_PLACEHOLDERS[form.category]} />
            {errors.description && <small className="event-form-error">{errors.description}</small>}
        </label>
    );

    return (
        <form className={`event-form ${compact ? 'is-compact' : ''}`} onSubmit={submit} noValidate>
            {/* The category is chosen once: a saved arrangement does not become a task. */}
            {!event && (
                <div className="event-category-switch" role="group" aria-label="Event category">
                    {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                        <button key={value} type="button"
                            className={form.category === value ? 'is-selected' : ''}
                            aria-pressed={form.category === value}
                            onClick={() => change('category', value)}>
                            {label}
                        </button>
                    ))}
                </div>
            )}

            <label className="event-form-field">
                <span>Name</span>
                <input ref={titleRef} value={form.title} maxLength={FIELD_LIMITS.eventTitle}
                    onChange={(event) => change('title', event.target.value)}
                    aria-invalid={Boolean(errors.title)} placeholder="Event name" />
                {errors.title && <small className="event-form-error">{errors.title}</small>}
            </label>

            {form.category === 'arrangement' && (
                <>
                    <div className="event-form-row">
                        <DateInput label="Start date" value={form.date} error={errors.date}
                            onChange={changeDate} />
                        <TimeInput label="Start time" value={form.start} error={errors.start}
                            onChange={changeStart} />
                    </div>
                    <div className="event-form-row">
                        <DateInput label="End date" value={form.endDate} error={errors.endDate} min={form.date}
                            onChange={changeEndDate} />
                        <TimeInput label="End time" value={form.end} error={errors.end}
                            after={isShortArrangement(form) ? form.start : ''}
                            onChange={changeEnd} />
                    </div>
                    <div className="event-form-field">
                        <div className="event-form-location-header">
                            <span>Location</span>
                            <div className="event-form-format" role="group" aria-label="Arrangement format">
                                {ARRANGEMENT_FORMATS.map(({ label, isOnline }) => (
                                    <button key={label} type="button"
                                        className={form.isOnline === isOnline ? 'is-selected' : ''}
                                        aria-pressed={form.isOnline === isOnline}
                                        onClick={() => changeLocation({ isOnline })}>
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {form.isOnline ? (
                            <input key="link" type="url" value={form.onlineLink} maxLength={FIELD_LIMITS.eventLocation}
                                onChange={(event) => changeLocation({ onlineLink: event.target.value })}
                                aria-label="Link" aria-invalid={Boolean(errors.location)}
                                placeholder="https://..." />
                        ) : (
                            <input key="address" value={form.location} maxLength={FIELD_LIMITS.eventLocation}
                                onChange={(event) => changeLocation({ location: event.target.value })}
                                aria-label="Address" aria-invalid={Boolean(errors.location)}
                                placeholder="Address" />
                        )}
                        {errors.location && <small className="event-form-error">{errors.location}</small>}
                    </div>
                    {descriptionField}
                    <InviteParticipants
                        attendees={form.attendees}
                        email={form.inviteEmail}
                        invitedEmails={(event?.attendees ?? []).map((attendee) => attendee.email)}
                        error={errors.inviteEmail}
                        onEmailChange={(value) => change('inviteEmail', value)}
                        onInvite={invite}
                        onRemove={(email) => change('attendees', form.attendees.filter((item) => item.email !== email))}
                    />
                </>
            )}

            {form.category === 'reminder' && (
                <>
                    <DateInput label="Date" value={form.date} error={errors.date}
                        onChange={changeDate} />
                    <div className="event-form-field">
                        <div className="event-form-location-header">
                            <span>Reminder time</span>
                            <div className="event-form-format" role="group" aria-label="Kind of the reminder time">
                                {REMINDER_KINDS.map(({ label, isAllDay }) => (
                                    <button key={label} type="button"
                                        className={form.isAllDay === isAllDay ? 'is-selected' : ''}
                                        aria-pressed={form.isAllDay === isAllDay}
                                        onClick={() => change('isAllDay', isAllDay)}>
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {form.isAllDay ? (
                            <p className="event-form-note">You will be reminded at {ALL_DAY_REMINDER_TIME}.</p>
                        ) : (
                            <TimeInput label="Reminder time" hideLabel value={form.reminderTime}
                                error={errors.reminderTime} onChange={(value) => change('reminderTime', value)} />
                        )}
                    </div>
                    {descriptionField}
                </>
            )}

            {form.category === 'task' && (
                <>
                    {descriptionField}
                    <DateInput label="Due date" value={form.dueDate} error={errors.dueDate}
                        onChange={(value) => change('dueDate', value)} />
                    {/* A new task is never done yet. */}
                    {event && (
                        <label className="event-form-checkbox">
                            <input type="checkbox" checked={form.completed}
                                onChange={(changeEvent) => change('completed', changeEvent.target.checked)} />
                            <span>Completed</span>
                        </label>
                    )}
                </>
            )}

            <SearchSelect label="Calendar" name="event-calendar" value={form.calendarId} options={calendarOptions}
                error={errors.calendarId} onChange={(value) => change('calendarId', value)} />

            <fieldset className="event-form-colors">
                <legend>Event color</legend>
                <button type="button" className={`event-form-default-color ${!form.color ? 'is-selected' : ''}`}
                    aria-label="Default, the calendar color" aria-pressed={!form.color}
                    onClick={() => change('color', '')}>
                    <span style={{ background: EVENT_COLORS[selectedCalendar?.color ?? 'blue'].bg }} />
                    Default
                </button>
                {Object.entries(EVENT_COLORS).map(([name, colors]) => (
                    <button type="button" key={name}
                        className={form.color === name ? 'is-selected' : ''}
                        aria-label={name} aria-pressed={form.color === name}
                        onClick={() => change('color', name)}>
                        <span style={{ background: colors.bg }} />
                    </button>
                ))}
            </fieldset>

            <footer className="event-form-actions">
                <button type="submit" className="event-form-submit" disabled={saving}>
                    {saving ? 'Saving...' : submitLabel ?? 'Save'}
                </button>
            </footer>
        </form>
    );
}
