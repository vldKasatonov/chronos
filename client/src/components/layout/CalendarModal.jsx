import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../data/sampleEvents';
import './CalendarModal.css';

export default function CalendarModal({ calendar = null, onSave, onClose }) {
    const [name, setName] = useState(calendar?.name ?? '');
    const [description, setDescription] = useState(calendar?.description ?? '');
    const [color, setColor] = useState(calendar?.color ?? 'blue');
    const [coauthorEmail, setCoauthorEmail] = useState('');
    const [coauthors, setCoauthors] = useState(
        calendar?.coauthors?.map((coauthor) =>
            typeof coauthor === 'string'
                ? { email: coauthor, role: 'viewer' }
                : coauthor
        ) ?? []
    );
    const [coauthorRole, setCoauthorRole] = useState('viewer');
    const [coauthorError, setCoauthorError] = useState('');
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

    const submit = (event) => {
        event.preventDefault();
        if (!name.trim() || submittingRef.current) return;
        submittingRef.current = true;
        try {
            onSave({
                name: name.trim(),
                description: description.trim(),
                color,
                coauthorEmails: coauthors.map((coauthor) => coauthor.email),
                coauthors,
            });
        } catch (error) {
            submittingRef.current = false;
            throw error;
        }
    };

    const addCoauthor = () => {
        const email = coauthorEmail.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            setCoauthorError('Enter a valid email address.');
            return;
        }
        if (coauthors.some((coauthor) => coauthor.email === email)) {
            setCoauthorError('This participant has already been added.');
            return;
        }
        setCoauthors((current) => [...current, { email, role: coauthorRole, status: 'pending' }]);
        setCoauthorEmail('');
        setCoauthorError('');
    };

    return createPortal(
        <div className="calendar-modal-backdrop" onMouseDown={onClose}>
            <form className="calendar-modal" onSubmit={submit} onMouseDown={(event) => event.stopPropagation()}>
                <h2>{calendar ? 'Edit calendar' : 'Create calendar'}</h2>
                <label>
                    Name
                    <input ref={inputRef} value={name} onChange={(event) => setName(event.target.value)}
                        required placeholder="Calendar name" />
                </label>
                <label>
                    Description
                    <textarea value={description} onChange={(event) => setDescription(event.target.value)}
                        placeholder="Optional calendar description" rows="3" />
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
                            placeholder="co-author@example.com" />
                        <select aria-label="Participant role" value={coauthorRole}
                            onChange={(event) => setCoauthorRole(event.target.value)}>
                            <option value="viewer">Viewer</option>
                            <option value="editor">Editor</option>
                        </select>
                        <button type="button" onClick={addCoauthor}>Invite</button>
                    </div>
                    {coauthorError && <small className="calendar-modal-error">{coauthorError}</small>}
                    <p className="calendar-modal-role-help">
                        Owner: full access · Editor: can create and manage their own events · Viewer: can view events only
                    </p>
                    {coauthors.length > 0 && (
                        <ul className="calendar-modal-coauthor-list">
                            {coauthors.map((coauthor) => (
                                <li key={coauthor.email}>
                                    <div>
                                        <span>{coauthor.email}</span>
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
                    <button type="submit" className="calendar-modal-save">{calendar ? 'Save' : 'Create'}</button>
                </div>
            </form>
        </div>,
        document.body
    );
}
