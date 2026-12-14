import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../utils/eventColors';
import { getCalendarParticipants } from '../../api/calendars';
import { getCurrentUser } from '../../api/auth';
import { getFieldErrors } from '../../api/errors';
import { FIELD_LIMITS } from '../../utils/fieldLimits';
import './CalendarModal.css';

export default function CalendarModal({ calendar = null, onSave, onClose }) {
    const [name, setName] = useState(calendar?.name ?? '');
    const [description, setDescription] = useState(calendar?.description ?? '');
    const [color, setColor] = useState(calendar?.color ?? 'blue');
    const [coauthorEmail, setCoauthorEmail] = useState('');
    const [coauthors, setCoauthors] = useState(() => getCalendarParticipants(calendar));
    const [coauthorRole, setCoauthorRole] = useState('viewer');
    const [coauthorError, setCoauthorError] = useState('');
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const inputRef = useRef(null);
    const submittingRef = useRef(false);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        inputRef.current?.focus();
        const handleKey = (event) => {
            if (event.key === 'Escape') onCloseRef.current();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    const submit = async (event) => {
        event.preventDefault();
        if (submittingRef.current) return;
        if (!name.trim()) {
            setErrors({ name: 'Enter a calendar name' });
            inputRef.current?.focus();
            return;
        }
        submittingRef.current = true;
        setSaving(true);
        try {
            await onSave({
                name: name.trim(),
                description: description.trim(),
                color,
                coauthors: coauthors.map(({ email, role }) => ({ email, role })),
            });
        } catch (error) {
            // The request error is shown as a toast, validation errors also under their fields;
            // the form stays open for another try.
            const { name: nameError, description: descriptionError } = getFieldErrors(error);
            setErrors({ name: nameError, description: descriptionError });
            submittingRef.current = false;
            setSaving(false);
        }
    };

    const addCoauthor = () => {
        const email = coauthorEmail.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            setCoauthorError('Enter a valid email address');
            return;
        }
        if (email === getCurrentUser()?.email?.trim().toLowerCase()) {
            setCoauthorError('You are the owner of this calendar');
            return;
        }
        if (coauthors.some((coauthor) => coauthor.email === email)) {
            setCoauthorError('This participant is already added');
            return;
        }
        setCoauthors((current) => [...current, { email, role: coauthorRole, status: 'pending' }]);
        setCoauthorEmail('');
        setCoauthorError('');
    };

    return createPortal(
        <div className="calendar-modal-backdrop" onMouseDown={onClose}>
            <form className="calendar-modal" onSubmit={submit} noValidate onMouseDown={(event) => event.stopPropagation()}>
                <h2>{calendar ? 'Edit calendar' : 'Create calendar'}</h2>
                <label>
                    Name
                    <input ref={inputRef} value={name} maxLength={FIELD_LIMITS.calendarName}
                        onChange={(event) => {
                            setName(event.target.value);
                            setErrors((current) => ({ ...current, name: undefined }));
                        }}
                        required aria-invalid={Boolean(errors.name)} placeholder="Calendar name" />
                    {errors.name && <small className="calendar-modal-error">{errors.name}</small>}
                </label>
                <label>
                    Description
                    <textarea value={description} maxLength={FIELD_LIMITS.calendarDescription}
                        onChange={(event) => {
                            setDescription(event.target.value);
                            setErrors((current) => ({ ...current, description: undefined }));
                        }}
                        aria-invalid={Boolean(errors.description)}
                        placeholder="Optional calendar description" rows="3" />
                    {errors.description && <small className="calendar-modal-error">{errors.description}</small>}
                </label>
                <fieldset className="calendar-modal-colors">
                    <legend>Event color</legend>
                    {Object.entries(EVENT_COLORS).map(([name, colors]) => (
                        <label key={name} title={name}>
                            <input type="radio" name="calendarColor" value={name} checked={color === name}
                                onChange={() => setColor(name)} />
                            <span style={{ background: colors.bg }} />
                        </label>
                    ))}
                </fieldset>
                <div className="calendar-modal-coauthors">
                    <label htmlFor="calendar-coauthor">Co-author email</label>
                    <div className="calendar-modal-coauthor-input">
                        <input id="calendar-coauthor" type="email" value={coauthorEmail}
                            onChange={(event) => {
                                setCoauthorEmail(event.target.value);
                                setCoauthorError('');
                            }}
                            placeholder="coauthor@example.com" />
                        <select aria-label="Participant role" value={coauthorRole}
                            onChange={(event) => setCoauthorRole(event.target.value)}>
                            <option value="viewer">Viewer</option>
                            <option value="editor">Editor</option>
                        </select>
                        <button type="button" onClick={addCoauthor}>Invite</button>
                    </div>
                    {coauthorError && <small className="calendar-modal-error">{coauthorError}</small>}
                    <p className="calendar-modal-role-help">
                        Owner: full access · Editor: create and manage own events · Viewer: view only
                    </p>
                    {coauthors.length > 0 && (
                        <ul className="calendar-modal-coauthor-list">
                            {coauthors.map((coauthor) => (
                                <li key={coauthor.email}>
                                    <div>
                                        <span>
                                            {coauthor.email}
                                            {coauthor.status === 'pending' && ' (invited)'}
                                        </span>
                                        <select value={coauthor.role ?? 'viewer'}
                                            onChange={(event) => setCoauthors((current) =>
                                                current.map((item) => item.email === coauthor.email
                                                    ? { ...item, role: event.target.value }
                                                    : item
                                                )
                                            )}>
                                            <option value="viewer">Viewer</option>
                                            <option value="editor">Editor</option>
                                        </select>
                                    </div>
                                    <button type="button" aria-label={`Remove ${coauthor.email}`}
                                        onClick={() => setCoauthors((current) =>
                                            current.filter((item) => item.email !== coauthor.email)
                                        )}>
                                        &times;
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                <div className="calendar-modal-actions">
                    <button type="button" onClick={onClose}>Cancel</button>
                    <button type="submit" className="calendar-modal-save" disabled={saving}>
                        {saving ? 'Saving...' : calendar ? 'Save' : 'Create'}
                    </button>
                </div>
            </form>
        </div>,
        document.body
    );
}
