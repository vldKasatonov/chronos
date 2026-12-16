import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './CalendarModal.css';

// The window of the calendar forms: the title, Cancel, the save button and Escape.
export default function CalendarModalFrame({ title, submitLabel, canSave, saving, onSubmit, onClose, children }) {
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const handleKey = (event) => {
            // Escape in an open role list closes only the list.
            if (event.key === 'Escape' && !event.defaultPrevented) onCloseRef.current();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    return createPortal(
        <div className="calendar-modal-backdrop" onMouseDown={onClose}>
            <form className="calendar-modal scroll-card" onSubmit={onSubmit} noValidate
                role="dialog" aria-modal="true" aria-label={title}
                onMouseDown={(event) => event.stopPropagation()}>
                <h2>{title}</h2>
                {children}
                <div className="calendar-modal-actions">
                    <button type="button" onClick={onClose}>Cancel</button>
                    <button type="submit" className="calendar-modal-save" disabled={saving || !canSave}>
                        {saving ? 'Saving...' : submitLabel}
                    </button>
                </div>
            </form>
        </div>,
        document.body
    );
}
