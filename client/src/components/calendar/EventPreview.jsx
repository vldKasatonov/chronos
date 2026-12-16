import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../utils/eventColors';
import ButtonIcon from '../ButtonIcon';
import Person from '../Person';
import EventCategoryIcon from './EventCategoryIcon';
import { isOnlineLink } from '../../utils/onlineLink';
import AttendeeStatus from './AttendeeStatus';
import EventLocation from './EventLocation';
import { LOCALE } from '../../utils/date';
import { isOverdue, isSeveralDays } from '../../utils/eventPeriod';
import './EventPreview.css';

const CATEGORY_NAMES = { arrangement: 'Arrangement', reminder: 'Reminder', task: 'Task' };

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full' });
const formatDay = (key) => dateFormatter.format(new Date(`${key}T00:00:00`));

export default function EventPreview({
    event,
    calendars = [],
    onEdit,
    onEditParticipants,
    onDelete,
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
    const { category } = event;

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
                        <span className="event-preview-category-icon"
                            style={{ background: colors.bg, color: colors.fg }}>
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
                    {isSeveralDays(event) ? (
                        <>
                            <div><dt>Starts</dt><dd>{formatDay(event.date)}, {event.start}</dd></div>
                            <div><dt>Ends</dt><dd>{formatDay(event.endDate)}, {event.end}</dd></div>
                        </>
                    ) : (
                        <>
                            <div><dt>{category === 'task' ? 'Due date' : 'Date'}</dt><dd>
                                {formatDay(event.date)}
                                {isOverdue(event) && <span className="event-preview-overdue">Overdue</span>}
                            </dd></div>
                            {event.start && <div><dt>Time</dt><dd>{event.start}–{event.end}</dd></div>}
                        </>
                    )}
                    {event.reminderTime && <div><dt>Reminder</dt><dd>{event.isAllDay ? `No specific time, reminds at ${event.reminderTime}` : event.reminderTime}</dd></div>}
                    <div><dt>Calendar</dt><dd>{calendarName}</dd></div>
                    <div><dt>Category</dt><dd>{CATEGORY_NAMES[category] ?? category}</dd></div>
                    {event.location && (
                        <div>
                            <dt>{isOnlineLink(event.location) ? 'Online' : 'Location'}</dt>
                            <dd><EventLocation location={event.location} /></dd>
                        </div>
                    )}
                    {event.description && <div><dt>Description</dt><dd>{event.description}</dd></div>}
                    {attendees.length > 0 && (
                        <div className="event-preview-participants">
                            <dt>Participants</dt>
                            <dd>
                                {attendees.map((attendee) => (
                                    <span key={attendee.email}>
                                        <Person name={attendee.name} email={attendee.email} avatar={attendee.avatar} />
                                        <AttendeeStatus status={attendee.status} />
                                    </span>
                                ))}
                            </dd>
                        </div>
                    )}
                    {event.ownerName && (
                        <div className="event-preview-author">
                            <dt>Author</dt>
                            <dd><Person name={event.ownerName} avatar={event.ownerAvatar} /></dd>
                        </div>
                    )}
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

                {/* Without the right to change the task it only shows the state. */}
                {category === 'task' && (
                    <label className={`event-preview-completion ${event.readonly ? 'is-readonly' : ''}`}>
                        <input
                            type="checkbox"
                            checked={Boolean(event.completed)}
                            disabled={event.readonly}
                            onChange={(changeEvent) => onToggleCompleted?.(changeEvent.target.checked)}
                        />
                        <span>{event.completed ? 'Completed' : event.readonly ? 'Not completed' : 'Mark as completed'}</span>
                    </label>
                )}

                {!event.readonly && (
                    <footer className="event-preview-actions">
                        <button type="button" className="event-preview-delete"
                            onClick={() => setConfirmDelete(true)}>
                            <ButtonIcon name="trash" />Delete
                        </button>
                        {category === 'arrangement' && (
                            <button type="button" onClick={() => onEditParticipants(event)}>
                                <ButtonIcon name="people" />Participants
                            </button>
                        )}
                        <button type="button" className="event-preview-edit"
                            onClick={() => onEdit(event)}>
                            <ButtonIcon name="pencil" />Edit
                        </button>
                    </footer>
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
                            <button type="button" className="is-danger" onClick={() => onDelete(event)}>
                                <ButtonIcon name="trash" />Delete
                            </button>
                        </footer>
                    </section>
                </div>
            )}
        </div>,
        document.body
    );
}
