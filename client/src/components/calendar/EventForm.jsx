import { useEffect, useRef, useState } from 'react';
import { EVENT_COLORS } from '../../utils/eventColors';
import { getFieldErrors } from '../../api/errors';
import { FIELD_LIMITS } from '../../utils/fieldLimits';
import { createInitialEventForm, eventFormErrorsFromApi } from './EventFormUtils';
import './EventForm.css';

const CATEGORY_LABELS = {
    meeting: 'Meeting',
    reminder: 'Reminder',
    task: 'Task',
};

const NOTIFY_OPTIONS = [
    ['', 'Do not remind'],
    ['0', 'At the start'],
    ['5', '5 minutes before'],
    ['15', '15 minutes before'],
    ['30', '30 minutes before'],
    ['60', '1 hour before'],
    ['1440', '1 day before'],
];

export default function EventForm({
    event = null,
    defaults = {},
    calendars = [],
    onSubmit,
    onCancel,
    onDelete,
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

    const change = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
    };

    const validate = () => {
        const nextErrors = {};
        if (!form.title.trim()) nextErrors.title = 'Enter a name';
        if (!form.date) nextErrors.date = 'Select a date';
        if (!form.calendarId) nextErrors.calendarId = 'Choose a calendar';
        if (form.category === 'meeting') {
            if (!form.start) nextErrors.start = 'Select a start time';
            if (!form.end) nextErrors.end = 'Select an end time';
            if (form.start && form.end && (
                form.endDate < form.date ||
                (form.endDate === form.date && form.end < form.start)
            )) {
                nextErrors.end = 'End time cannot be earlier than start time';
            }
            const invitations = form.inviteEmail
                .split(',')
                .map((email) => email.trim())
                .filter(Boolean);
            if (invitations.some((email) => !/^\S+@\S+\.\S+$/.test(email))) {
                nextErrors.inviteEmail = 'Enter valid email addresses separated by commas';
            }
        }
        if (form.category === 'reminder') {
            if (!form.reminderTime) nextErrors.reminderTime = 'Select a reminder time';
            if (!form.reminderText.trim()) nextErrors.reminderText = 'Enter reminder text';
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
                // Empty means "use the calendar color", which follows later changes of the calendar.
                color: form.color,
            });
        } catch (error) {
            // Validation errors of the API go under their fields; the toast shows the rest.
            setErrors((current) => ({ ...current, ...eventFormErrorsFromApi(getFieldErrors(error), form.category) }));
            setSaving(false);
        }
    };

    return (
        <form className={`event-form ${compact ? 'is-compact' : ''}`} onSubmit={submit} noValidate>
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

            <label className="event-form-field">
                <span>Name</span>
                <input ref={titleRef} value={form.title} maxLength={FIELD_LIMITS.eventTitle}
                    onChange={(event) => change('title', event.target.value)}
                    aria-invalid={Boolean(errors.title)} placeholder="Event name" />
                {errors.title && <small className="event-form-error">{errors.title}</small>}
            </label>

            {form.category === 'meeting' && (
                <>
                    <div className="event-form-row">
                        <label className="event-form-field">
                            <span>Start date</span>
                            <input type="date" value={form.date}
                                onChange={(event) => change('date', event.target.value)}
                                aria-invalid={Boolean(errors.date)} />
                            {errors.date && <small className="event-form-error">{errors.date}</small>}
                        </label>
                        <label className="event-form-field">
                            <span>End date</span>
                            <input type="date" value={form.endDate}
                                onChange={(event) => change('endDate', event.target.value)} />
                        </label>
                    </div>
                    <div className="event-form-row">
                        <label className="event-form-field">
                            <span>Start time</span>
                            <input type="time" step="60" value={form.start}
                                onChange={(event) => change('start', event.target.value)}
                                aria-invalid={Boolean(errors.start)} />
                            {errors.start && <small className="event-form-error">{errors.start}</small>}
                        </label>
                        <label className="event-form-field">
                            <span>End time</span>
                            <input type="time" step="60" value={form.end}
                                onChange={(event) => change('end', event.target.value)}
                                aria-invalid={Boolean(errors.end)} />
                            {errors.end && <small className="event-form-error">{errors.end}</small>}
                        </label>
                    </div>
                    <label className="event-form-field">
                        <span>Location</span>
                        <input value={form.location} maxLength={FIELD_LIMITS.eventLocation}
                            onChange={(event) => change('location', event.target.value)}
                            aria-invalid={Boolean(errors.location)} placeholder="Room or address" />
                        {errors.location && <small className="event-form-error">{errors.location}</small>}
                    </label>
                    <label className="event-form-field">
                        <span>Description</span>
                        <textarea value={form.description}
                            onChange={(event) => change('description', event.target.value)}
                            rows="3" maxLength={FIELD_LIMITS.eventDescription}
                            aria-invalid={Boolean(errors.description)} placeholder="Meeting details" />
                        {errors.description && <small className="event-form-error">{errors.description}</small>}
                    </label>
                    <label className="event-form-field">
                        <span>Remind me</span>
                        <select value={form.notifyBefore} onChange={(event) => change('notifyBefore', event.target.value)}>
                            {NOTIFY_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </label>
                    <label className="event-form-field">
                        <span>Invite participants</span>
                        <input type="text" value={form.inviteEmail}
                            onChange={(event) => {
                                change('inviteEmail', event.target.value);
                            }}
                            aria-invalid={Boolean(errors.inviteEmail)}
                            placeholder="name@example.com, other@example.com" />
                        {errors.inviteEmail && <small className="event-form-error">{errors.inviteEmail}</small>}
                        {!errors.inviteEmail && form.inviteEmail && (
                            <small className="event-form-hint">Separate multiple addresses with commas</small>
                        )}
                    </label>
                </>
            )}

            {form.category === 'reminder' && (
                <>
                    <label className="event-form-field">
                        <span>Date</span>
                        <input type="date" value={form.date}
                            onChange={(event) => change('date', event.target.value)}
                            aria-invalid={Boolean(errors.date)} />
                        {errors.date && <small className="event-form-error">{errors.date}</small>}
                    </label>
                    <label className="event-form-field">
                        <span>Reminder time</span>
                        <input type="time" step="60" value={form.reminderTime}
                            onChange={(event) => change('reminderTime', event.target.value)}
                            aria-invalid={Boolean(errors.reminderTime)} />
                        {errors.reminderTime && <small className="event-form-error">{errors.reminderTime}</small>}
                    </label>
                    <label className="event-form-field">
                        <span>Reminder text</span>
                        <textarea value={form.reminderText}
                            onChange={(event) => change('reminderText', event.target.value)}
                            rows="3" maxLength={FIELD_LIMITS.eventDescription}
                            aria-invalid={Boolean(errors.reminderText)} />
                        {errors.reminderText && <small className="event-form-error">{errors.reminderText}</small>}
                    </label>
                </>
            )}

            {form.category === 'task' && (
                <>
                    <label className="event-form-field">
                        <span>Description</span>
                        <textarea value={form.description}
                            onChange={(event) => change('description', event.target.value)}
                            rows="3" maxLength={FIELD_LIMITS.eventDescription}
                            aria-invalid={Boolean(errors.description)} placeholder="Task details" />
                        {errors.description && <small className="event-form-error">{errors.description}</small>}
                    </label>
                    <label className="event-form-field">
                        <span>Due date</span>
                        <input type="date" value={form.dueDate}
                            onChange={(event) => change('dueDate', event.target.value)}
                            aria-invalid={Boolean(errors.dueDate)} />
                        {errors.dueDate && <small className="event-form-error">{errors.dueDate}</small>}
                    </label>
                    <label className="event-form-checkbox">
                        <input type="checkbox" checked={form.completed}
                            onChange={(event) => change('completed', event.target.checked)} />
                        <span>Completed</span>
                    </label>
                </>
            )}

            <label className="event-form-field">
                <span>Calendar</span>
                <select value={form.calendarId}
                    onChange={(event) => change('calendarId', event.target.value)}
                    aria-invalid={Boolean(errors.calendarId)}>
                    {editableCalendars.map((calendar) => (
                        <option key={calendar.id} value={calendar.id}>
                            {calendar.name}{['editor', 'viewer'].includes(calendar.role) ? ' (shared)' : ''}
                        </option>
                    ))}
                </select>
                {errors.calendarId && <small className="event-form-error">{errors.calendarId}</small>}
            </label>

            <fieldset className="event-form-colors">
                <legend>Event color</legend>
                <button type="button" className={!form.color ? 'is-selected' : ''}
                    onClick={() => change('color', '')} title="Use calendar color">
                    <span className="event-form-calendar-color"
                        style={{ background: EVENT_COLORS[selectedCalendar?.color ?? 'blue'].bg }} />
                </button>
                {Object.entries(EVENT_COLORS).map(([name, colors]) => (
                    <button type="button" key={name}
                        className={form.color === name ? 'is-selected' : ''}
                        onClick={() => change('color', name)} title={name}>
                        <span style={{ background: colors.bg }} />
                    </button>
                ))}
            </fieldset>

            <footer className={`event-form-actions ${onDelete ? 'has-delete' : ''}`}>
                {onDelete && (
                    <button type="button" className="event-form-delete" onClick={onDelete}>
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M3.75 5.5h12.5M8 5.5V3.75h4V5.5m2.5 0-.65 10.1a1.5 1.5 0 0 1-1.5 1.4h-4.7a1.5 1.5 0 0 1-1.5-1.4L5.5 5.5m2.75 3v5m3.5-5v5" />
                        </svg>
                        Delete event
                    </button>
                )}
                <div className="event-form-primary-actions">
                    {onCancel && <button type="button" className="event-form-cancel" onClick={onCancel}>Cancel</button>}
                    <button type="submit" className="event-form-submit" disabled={saving}>
                        {saving ? 'Saving...' : submitLabel ?? 'Save'}
                    </button>
                </div>
            </footer>
        </form>
    );
}
