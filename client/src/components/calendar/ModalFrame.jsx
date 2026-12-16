import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import './EventModal.css';

// The window of the event forms: the title, the close button and Escape.
export default function ModalFrame({ title, onClose, children }) {
    const titleId = useId();
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const handleKey = (keyboardEvent) => {
            if (keyboardEvent.key !== 'Escape' || keyboardEvent.isComposing) return;
            // Here Escape may be closing the date picker of the phone: the next one closes the window.
            if (keyboardEvent.target?.matches?.('input[type="date"]')) {
                keyboardEvent.target.blur();
                return;
            }
            onCloseRef.current();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    return createPortal(
        <div className="event-modal-backdrop" onMouseDown={onClose}>
            <div
                className="event-modal scroll-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}
            >
                <header className="event-modal-header">
                    <h2 id={titleId}>{title}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M7 7l10 10M17 7 7 17" />
                        </svg>
                    </button>
                </header>
                {children}
            </div>
        </div>,
        document.body
    );
}
