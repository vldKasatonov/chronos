import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { EVENT_COLORS } from '../../data/sampleEvents';
import EventCategoryIcon from './EventCategoryIcon';
import { getPublicUserProfile } from '../../api/auth';
import { getEventInvitations } from '../../api/calendar';
import './EventPreview.css';

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

export default function EventPreview({
    event,
    calendars = [],
    onEdit,
    onDelete,
    onColorChange,
    onToggleCompleted,
    onClose,
}) {
    const navigate = useNavigate();
    const closeRef = useRef(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const calendar = calendars.find((item) => item.id === event.calendarId);
    const colors = EVENT_COLORS[event.color] ?? EVENT_COLORS.blue;
    const invitations = getEventInvitations(event.id);
    const owner = event.owner ? getPublicUserProfile(event.owner) : null;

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
                className="event-preview"
                role="dialog"
                aria-modal="true"
                aria-labelledby="event-preview-title"
                onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}
            >
                <header className="event-preview-header">
                    <div>
                        <span className="event-preview-category-icon" style={{ color: colors.bg }}>
                            <EventCategoryIcon category={event.category ?? 'meeting'} completed={event.completed} />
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
                    <div><dt>Calendar</dt><dd>{calendar?.name ?? 'Main'}</dd></div>
                    <div><dt>Category</dt><dd>{event.category ?? 'meeting'}</dd></div>
                    {event.location && <div><dt>Location</dt><dd>{event.location}</dd></div>}
                    {event.description && <div><dt>Description</dt><dd>{event.description}</dd></div>}
                    {event.reminderText && <div><dt>Reminder text</dt><dd>{event.reminderText}</dd></div>}
                    {invitations.length > 0 && (
                        <div className="event-preview-participants">
                            <dt>Participants</dt>
                            <dd>
                                {invitations.map((invitation) => {
                                    const participant = getPublicUserProfile(invitation.email);
                                    return (
                                        <span key={invitation.id}>
                                            {participant ? (
                                                <button type="button" className="event-preview-profile-link"
                                                    onClick={() => navigate(`/people/${encodeURIComponent(participant.login)}`)}>
                                                    {participant.fullName || participant.login}
                                                </button>
                                            ) : <span>{invitation.email}</span>}
                                            <span className={`event-preview-status is-${invitation.status}`}>
                                                {invitation.status === 'accepted'
                                                    ? 'accepted'
                                                    : invitation.status === 'declined'
                                                        ? 'declined'
                                                        : 'pending'}
                                            </span>
                                        </span>
                                    );
                                })}
                            </dd>
                        </div>
                    )}
                    {event.owner && (
                        <div>
                            <dt>Author</dt>
                            <dd>{owner ? (
                                <button type="button" className="event-preview-profile-link"
                                    onClick={() => navigate(`/people/${encodeURIComponent(owner.login)}`)}>
                                    {owner.fullName || owner.login}
                                </button>
                            ) : event.owner}</dd>
                        </div>
                    )}
                </dl>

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
