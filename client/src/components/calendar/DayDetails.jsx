import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../data/sampleEvents';
import './DayDetails.css';

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

export default function DayDetails({ date, events, onClose, onEditEvent }) {
    const closeButtonRef = useRef(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const previouslyFocused = document.activeElement;
        closeButtonRef.current?.focus();

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onCloseRef.current();
            } else if (e.key === 'Tab') {
                e.preventDefault();
                closeButtonRef.current?.focus();
            }
        };
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            previouslyFocused?.focus?.();
        };
    }, []);

    return createPortal(
        <div className="day-details-backdrop" onClick={onClose}>
            <div
                className="day-details themed-scrollbar"
                role="dialog"
                aria-modal="true"
                aria-labelledby="day-details-title"
                onClick={(e) => e.stopPropagation()}
            >
                <header className="day-details-header">
                    <h2 id="day-details-title" className="day-details-title">
                        {dateFormatter.format(date)}
                    </h2>
                    <button
                        ref={closeButtonRef}
                        type="button"
                        className="day-details-close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                    </button>
                </header>

                {events.length === 0 ? (
                    <p className="day-details-empty">No events on this day</p>
                ) : (
                    <ul className="day-details-list">
                        {events.map((event) => {
                            const colors = EVENT_COLORS[event.color] ?? EVENT_COLORS.blue;
                            return (
                                <li
                                    key={event.id}
                                    className="day-details-item"
                                    role={onEditEvent ? 'button' : undefined}
                                    tabIndex={onEditEvent ? 0 : undefined}
                                    onClick={() => onEditEvent?.(event)}
                                    onKeyDown={(e) => {
                                        if (onEditEvent && (e.key === 'Enter' || e.key === ' ')) {
                                            e.preventDefault();
                                            onEditEvent(event);
                                        }
                                    }}
                                >
                                    <span className="day-details-swatch" style={{ background: colors.bg }} />
                                    <span className="day-details-name">{event.title}</span>
                                    <span className="day-details-time">
                                        {event.start ? `${event.start}–${event.end}` : 'All day'}
                                    </span>
                                    {event.description && (
                                        <span className="day-details-description">{event.description}</span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>,
        document.body
    );
}