import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getFieldErrors } from '../../api/errors';
import { FIELD_LIMITS } from '../../utils/fieldLimits';
import './SlotPopover.css';

const nextDay = (key) => {
    const next = new Date(`${key}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return next.toISOString().slice(0, 10);
};

export default function SlotPopover({ date, start = '', calendars, position, onSave, onClose }) {
    const nameRef = useRef(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);
    const [category, setCategory] = useState('meeting');
    const [title, setTitle] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        nameRef.current?.focus();
        const handleKey = (keyboardEvent) => {
            if (keyboardEvent.key === 'Escape') onCloseRef.current();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    const submit = async (event) => {
        event.preventDefault();
        if (saving) return;
        if (!title.trim()) {
            setError('Enter a name');
            return;
        }
        const editable = calendars.filter((item) => item.checked !== false && item.readonly !== true);
        const calendar = editable.find((item) => item.type === 'main') ?? editable[0];
        if (!calendar) {
            setError('No calendar you can add events to');
            return;
        }
        const end = start
            ? `${String((Number(start.split(':')[0]) + 1) % 24).padStart(2, '0')}:${start.split(':')[1]}`
            : '';
        setSaving(true);
        try {
            await onSave({
                title: title.trim(),
                category,
                date,
                // A meeting starting at 23:xx ends on the next day.
                endDate: category === 'meeting' && end && end < start ? nextDay(date) : date,
                start: category === 'meeting' ? start : '',
                end: category === 'meeting' ? end : '',
                reminderTime: category === 'reminder' ? (start || '09:00') : '',
                reminderText: category === 'reminder' ? title.trim() : '',
                dueDate: category === 'task' ? date : '',
                calendarId: calendar.id,
                color: '',
            });
        } catch (error) {
            // The request error is shown as a toast; a title error of the API also goes under the field.
            const titleError = getFieldErrors(error).title;
            if (titleError) setError(titleError);
            setSaving(false);
        }
    };

    const width = 330;
    const left = Math.min(Math.max(12, position?.x ?? 12), window.innerWidth - width - 12);
    const top = Math.max(12, Math.min((position?.y ?? 12) - 90, window.innerHeight - 232));

    return createPortal(
        <div className="slot-popover-backdrop" onMouseDown={onClose}>
            <form
                className="slot-popover"
                style={{ left, top }}
                onSubmit={submit}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div className="slot-popover-category" role="group" aria-label="Event category">
                    {[
                        ['meeting', 'Meeting'],
                        ['reminder', 'Reminder'],
                        ['task', 'Task'],
                    ].map(([value, label]) => (
                        <button type="button" key={value}
                            className={category === value ? 'is-selected' : ''}
                            aria-pressed={category === value}
                            onClick={() => setCategory(value)}>
                            {label}
                        </button>
                    ))}
                </div>
                <input ref={nameRef} value={title} maxLength={FIELD_LIMITS.eventTitle} onChange={(event) => {
                    setTitle(event.target.value);
                    setError('');
                }} placeholder="Event name" aria-invalid={Boolean(error)} />
                {error && <small className="slot-popover-error">{error}</small>}
                <div className="slot-popover-actions">
                    <button type="button" onClick={onClose}>Cancel</button>
                    <button type="submit" className="slot-popover-save" disabled={saving}>
                        {saving ? 'Saving...' : 'Create'}
                    </button>
                </div>
            </form>
        </div>,
        document.body
    );
}
