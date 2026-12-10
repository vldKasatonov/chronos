import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './DayActionModal.css';

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

export default function DayActionModal({ date, eventCount, onCreate, onViewEvents, onClose }) {
    const createButtonRef = useRef(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        createButtonRef.current?.focus();
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onCloseRef.current();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return createPortal(
        <div className="day-action-backdrop" onMouseDown={onClose}>
            <section
                className="day-action-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="day-action-title"
                onMouseDown={(event) => event.stopPropagation()}
            >
                <header className="day-action-header">
                    <div>
                        <h2 id="day-action-title">What would you like to do?</h2>
                        <p>{dateFormatter.format(date)}</p>
                    </div>
                    <button type="button" className="day-action-close" onClick={onClose} aria-label="Close">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M7 7l10 10M17 7 7 17" />
                        </svg>
                    </button>
                </header>
                <div className="day-action-options">
                    <button ref={createButtonRef} type="button" className="day-action-option"
                        onClick={onCreate}>
                        <span className="day-action-option-icon" aria-hidden="true">+</span>
                        <span>
                            <strong>Create a new event</strong>
                            <small>Add an event to this day</small>
                        </span>
                    </button>
                    <button type="button" className="day-action-option" onClick={onViewEvents}>
                        <span className="day-action-option-icon day-action-list-icon" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
                            </svg>
                        </span>
                        <span>
                            <strong>View all events</strong>
                            <small>{eventCount === 1 ? '1 event' : `${eventCount} events`} on this day</small>
                        </span>
                    </button>
                </div>
            </section>
        </div>,
        document.body
    );
}
