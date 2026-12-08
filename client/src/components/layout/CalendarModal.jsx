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
        calendar?.coauthors?.map((coauthor) => coauthor.email) ?? []
    );
    const inputRef = useRef(null);
    const submittingRef = useRef(false);

    useEffect(() => {
        inputRef.current?.focus();
        const handleKey = (event) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [onClose]);

    const submit = (event) => {
        event.preventDefault();
        if (!name.trim() || submittingRef.current) return;
        submittingRef.current = true;
        try {
            onSave({
                name: name.trim(),
                description: description.trim(),
                color,
                coauthorEmails: coauthors,
            });
        } catch (error) {
            submittingRef.current = false;
            throw error;
        }
    };

    const addCoauthor = () => {
        const email = coauthorEmail.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email) || coauthors.includes(email)) return;
        setCoauthors((current) => [...current, email]);
        setCoauthorEmail('');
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
                            onChange={(event) => setCoauthorEmail(event.target.value)}
                            placeholder="coauthor@example.com" />
                        <button type="button" onClick={addCoauthor}>Add</button>
                    </div>
                    {coauthors.length > 0 && (
                        <ul className="calendar-modal-coauthor-list">
                            {coauthors.map((email) => (
                                <li key={email}>
                                    <span>{email}</span>
                                    <button type="button" aria-label={`Remove ${email}`}
                                        onClick={() => setCoauthors((current) => current.filter((item) => item !== email))}>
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
