import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../utils/eventColors';
import EventCategoryIcon from './EventCategoryIcon';
import { getEventCategory } from '../../data/eventCategories';
import './EventPreview.css';

const CATEGORY_NAMES = { meeting: 'Meeting', reminder: 'Reminder', task: 'Task' };
const STATUS_NAMES = { accepted: 'accepted', declined: 'declined', pending: 'pending' };

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

export default function EventPreview({
    event,
    calendars = [],
    onEdit,
    onDelete,
    onColorChange,
    onToggleCompleted,
    onRespond,
    onClose,
}) {
    const [answering, setAnswering] = useState(false);
    const respond = async (status) => {
        setAnswering(true);
        try {
            await onRespond?.(status);
        } finally {
            setAnswering(false);
        }
    };
    const closeRef = useRef(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const calendar = calendars.find((item) => item.id === event.calendarId);
    // An event the user is invited to belongs to someone else's calendar.
    const calendarName = calendar?.name ?? (event.myStatus ? 'Invitation' : 'Calendar');
    const colors = EVENT_COLORS[event.color] ?? EVENT_COLORS.blue;
    const attendees = event.attendees ?? [];
    const category = getEventCategory(event);

    useEffect(() => {
        closeRef.current?.focus();
        const handleKey = (keyboardEvent) => {
            if (keyboardEvent.key === 'Escape') onCloseRef.current();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    return createPortal(
        <div className="event-preview-backdrop" onMouseDown={onClose}>
            <section
                className="event-preview scroll-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="event-preview-title"
                onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}
            >
                <header className="event-preview-header">
                    <div>
                        <span className="event-preview-category-icon" style={{ color: colors.bg }}>
                            <EventCategoryIcon category={category} completed={event.completed} />
                        </span>
                        <h2 id="event-preview-title">{event.title}</h2>
                    </div>
                    <button ref={closeRef} type="button" onClick={onClose} aria-label="Close">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M7 7l10 10M17 7 7 17" />
                        </svg>
                    </button>
                </header>

                <dl className="event-preview-details">
                    <div><dt>Date</dt><dd>{dateFormatter.format(new Date(`${event.date}T00:00:00`))}</dd></div>
                    {event.start && <div><dt>Time</dt><dd>{event.start}–{event.end}</dd></div>}
                    {event.reminderTime && <div><dt>Reminder</dt><dd>{event.reminderTime}</dd></div>}
                    {event.dueDate && <div><dt>Due date</dt><dd>{event.dueDate}</dd></div>}
                    <div><dt>Calendar</dt><dd>{calendarName}</dd></div>
                    <div><dt>Category</dt><dd>{CATEGORY_NAMES[category] ?? category}</dd></div>
                    {event.location && <div><dt>Location</dt><dd>{event.location}</dd></div>}
                    {event.description && <div><dt>Description</dt><dd>{event.description}</dd></div>}
                    {event.reminderText && <div><dt>Reminder text</dt><dd>{event.reminderText}</dd></div>}
                    {attendees.length > 0 && (
                        <div className="event-preview-participants">
                            <dt>Participants</dt>
                            <dd>
                                {attendees.map((attendee) => {
                                    const status = STATUS_NAMES[attendee.status] ?? 'pending';
                                    return (
                                        <span key={attendee.email}>
                                            <span>{attendee.email}</span>
                                            <span className={`event-preview-status is-${status}`}>{status}</span>
                                        </span>
                                    );
                                })}
                            </dd>
                        </div>
                    )}
                    {event.ownerName && <div><dt>Author</dt><dd>{event.ownerName}</dd></div>}
                </dl>

                {event.myStatus && onRespond && (
                    <div className="event-preview-rsvp" role="group" aria-label="Your answer">
                        <span>
                            {event.myStatus === 'pending' ? 'Will you attend?' : `You ${event.myStatus} this invitation`}
                        </span>
                        {event.myStatus !== 'declined' && (
                            <button type="button" disabled={answering} onClick={() => respond('declined')}>
                                Decline
                            </button>
                        )}
                        {event.myStatus !== 'accepted' && (
                            <button type="button" className="is-primary" disabled={answering}
                                onClick={() => respond('accepted')}>
                                Accept
                            </button>
                        )}
                    </div>
                )}

                {event.category === 'task' && !event.readonly && (
                    <label className="event-preview-completion">
                        <input
                            type="checkbox"
                            checked={Boolean(event.completed)}
                            onChange={(changeEvent) => onToggleCompleted?.(changeEvent.target.checked)}
                        />
                        <span>{event.completed ? 'Completed' : 'Mark as completed'}</span>
                    </label>
                )}

                {!event.readonly && (
                    <>
                        <fieldset className="event-preview-colors">
                            <legend>Event color</legend>
                            {Object.entries(EVENT_COLORS).map(([name, color]) => (
                                <button type="button" key={name}
                                    className={event.color === name ? 'is-selected' : ''}
                                    onClick={() => onColorChange?.(name)}
                                    aria-label={`Change color to ${name}`}>
                                    <span style={{ background: color.bg }} />
                                </button>
                            ))}
                        </fieldset>
                        <footer className="event-preview-actions">
                            <button type="button" className="event-preview-delete"
                                onClick={() => setConfirmDelete(true)}>Delete</button>
                            <button type="button" className="event-preview-edit"
                                onClick={() => onEdit(event)}>Edit</button>
                        </footer>
                    </>
                )}
            </section>

            {confirmDelete && (
                <div className="event-delete-confirm-backdrop" onMouseDown={() => setConfirmDelete(false)}>
                    <section className="event-delete-confirm" role="alertdialog" aria-modal="true"
                        onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}>
                        <h3>Delete event?</h3>
                        <p>Are you sure you want to delete <strong>{event.title}</strong>?</p>
                        <footer>
                            <button type="button" onClick={() => setConfirmDelete(false)}>Cancel</button>
                            <button type="button" className="is-danger" onClick={() => onDelete(event)}>Delete</button>
                        </footer>
                    </section>
                </div>
            )}
        </div>,
        document.body
    );
}
