import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../data/sampleEvents';
import './EventModal.css';

export default function EventModal({ date, event, calendars = [], onSave, onDelete, onClose }) {
    const titleRef = useRef(null);
    const initialCalendar = calendars.find((calendar) => calendar.checked)?.id ?? 'main';
    const initialCalendarColor = calendars.find((calendar) => calendar.id === initialCalendar)?.color ?? 'blue';
    const hourOptions = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'));
    const minuteOptions = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'));
    const [form, setForm] = useState({
        title: event?.title ?? '',
        description: event?.description ?? '',
        date: event?.date ?? date,
        endDate: event?.endDate ?? event?.date ?? date,
        start: event?.start ?? '',
        end: event?.end ?? '',
        color: event?.color ?? initialCalendarColor,
        category: event?.category ?? 'meeting',
        calendarId: event?.calendarId ?? initialCalendar,
        inviteEmail: '',
    });

    useEffect(() => {
        titleRef.current?.focus();
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [onClose]);

    const change = (e) => {
        if (e.target.name === 'calendarId') {
            const selected = calendars.find((calendar) => calendar.id === e.target.value);
            setForm((current) => ({
                ...current,
                calendarId: e.target.value,
                color: selected?.readonly ? current.color : (selected?.color ?? current.color),
            }));
            return;
        }
        setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    };

    const splitTime = (time) => {
        if (!time) return { hour: '', minute: '' };
        const [hour, minute] = time.split(':');
        return { hour, minute };
    };

    const changeTime = (field, part, value) => {
        setForm((current) => {
            const selected = splitTime(current[field]);
            const next = { ...selected, [part]: value };
            if (!next.hour || !next.minute) {
                return { ...current, [field]: '' };
            }
            return { ...current, [field]: `${next.hour}:${next.minute}` };
        });
    };

    const submit = (e) => {
        e.preventDefault();
        if (!form.title.trim()) return;
        onSave({
            ...event,
            ...form,
            title: form.title.trim(),
            endDate: form.endDate || form.date,
        });
    };

    return createPortal(
        <div className="event-modal-backdrop" onMouseDown={onClose}>
            <div className="event-modal" role="dialog" aria-modal="true" aria-labelledby="event-modal-title"
                onMouseDown={(e) => e.stopPropagation()}>
                <header className="event-modal-header">
                    <h2 id="event-modal-title">{event ? 'Edit event' : 'Create event'}</h2>
                    <button type="button" onClick={onClose} aria-label="Close">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M7 7l10 10M17 7 7 17" />
                        </svg>
                    </button>
                </header>
                <form onSubmit={submit}>
                    <label>Title
                        <input ref={titleRef} name="title" value={form.title} onChange={change} required />
                    </label>
                    <label>Description
                        <textarea name="description" value={form.description} onChange={change}
                            placeholder="Add event details" rows="3" />
                    </label>
                    <div className="event-modal-row">
                        <label>Start date
                            <input type="date" name="date" value={form.date} onChange={change} required />
                        </label>
                        <label>End date
                            <input type="date" name="endDate" value={form.endDate} onChange={change} />
                        </label>
                    </div>
                    <div className="event-modal-row">
                        <label>Start time
                            <span className="event-modal-time">
                                <select aria-label="Start hour" value={splitTime(form.start).hour}
                                    onChange={(e) => changeTime('start', 'hour', e.target.value)}>
                                    <option value="">--</option>
                                    {hourOptions.map((hour) => <option key={hour} value={hour}>{hour}</option>)}
                                </select>
                                <span aria-hidden="true">:</span>
                                <select aria-label="Start minute" value={splitTime(form.start).minute}
                                    onChange={(e) => changeTime('start', 'minute', e.target.value)}>
                                    <option value="">--</option>
                                    {minuteOptions.map((minute) => <option key={minute} value={minute}>{minute}</option>)}
                                </select>
                            </span>
                        </label>
                        <label>End time
                            <span className="event-modal-time">
                                <select aria-label="End hour" value={splitTime(form.end).hour}
                                    onChange={(e) => changeTime('end', 'hour', e.target.value)}>
                                    <option value="">--</option>
                                    {hourOptions.map((hour) => <option key={hour} value={hour}>{hour}</option>)}
                                </select>
                                <span aria-hidden="true">:</span>
                                <select aria-label="End minute" value={splitTime(form.end).minute}
                                    onChange={(e) => changeTime('end', 'minute', e.target.value)}>
                                    <option value="">--</option>
                                    {minuteOptions.map((minute) => <option key={minute} value={minute}>{minute}</option>)}
                                </select>
                            </span>
                        </label>
                    </div>
                    <label>Type
                        <select name="category" value={form.category} onChange={change}>
                            <option value="meeting">Meeting</option>
                            <option value="reminder">Reminder</option>
                            <option value="task">Task</option>
                        </select>
                    </label>
                    <label>Calendar
                        <select name="calendarId" value={form.calendarId} onChange={change}>
                            {calendars.filter((calendar) => calendar.role !== 'subscriber').map((calendar) => (
                                <option key={calendar.id} value={calendar.id}>{calendar.name}</option>
                            ))}
                        </select>
                    </label>
                    <fieldset className="event-modal-colors">
                        <legend>Color</legend>
                        {Object.entries(EVENT_COLORS).map(([name, colors]) => (
                            <label key={name} title={name}>
                                <input type="radio" name="color" value={name} checked={form.color === name}
                                    onChange={change} />
                                <span style={{ background: colors.bg }} />
                            </label>
                        ))}
                    </fieldset>
                    <label>Invite by email
                        <input type="email" name="inviteEmail" value={form.inviteEmail}
                            onChange={change} placeholder="friend@example.com" />
                    </label>
                    <footer className="event-modal-actions">
                        {event && <button type="button" className="event-modal-delete"
                            onClick={() => onDelete(event)}>Delete</button>}
                        <button type="button" onClick={onClose}>Cancel</button>
                        <button type="submit" className="event-modal-save">Save</button>
                    </footer>
                </form>
            </div>
        </div>,
        document.body
    );
}
