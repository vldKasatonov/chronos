import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './CalendarModal.css';

export default function CalendarModal({ onCreate, onClose }) {
    const [name, setName] = useState('');
    const [coauthorEmail, setCoauthorEmail] = useState('');
    const [coauthors, setCoauthors] = useState([]);
    const inputRef = useRef(null);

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
        if (name.trim()) onCreate(name.trim(), coauthors);
    };

    const addCoauthor = () => {
        const email = coauthorEmail.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) return;
        if (coauthors.includes(email)) return;
        setCoauthors((current) => [...current, email]);
        setCoauthorEmail('');
    };

    return createPortal(
        <div className="calendar-modal-backdrop" onMouseDown={onClose}>
            <form className="calendar-modal" onSubmit={submit} onMouseDown={(event) => event.stopPropagation()}>
                <h2>Create calendar</h2>
                <label>
                    Calendar name
                    <input ref={inputRef} value={name} onChange={(event) => setName(event.target.value)} required />
                </label>
                <div className="calendar-modal-coauthors">
                    <label htmlFor="calendar-coauthor">Co-author email</label>
                    <div className="calendar-modal-coauthor-input">
                        <input
                            id="calendar-coauthor"
                            type="email"
                            value={coauthorEmail}
                            onChange={(event) => setCoauthorEmail(event.target.value)}
                            placeholder="coauthor@example.com"
                        />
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
                    <button type="submit" className="calendar-modal-save">Create</button>
                </div>
            </form>
        </div>,
        document.body
    );
}
