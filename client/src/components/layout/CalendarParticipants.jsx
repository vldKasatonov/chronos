import ButtonIcon from '../ButtonIcon';
import Person from '../Person';
import ViewSelect from './ViewSelect';

const ROLE_OPTIONS = [
    { value: 'viewer', label: 'Viewer' },
    { value: 'editor', label: 'Editor' },
];

// The people of a calendar with their roles; new ones are added by email. draft is the person being typed: { email, role }.
export default function CalendarParticipants({
    participants, draft, error, inputRef, onDraftChange, onAdd, onChange,
}) {
    return (
        <div className="calendar-modal-coauthors">
            <label htmlFor="calendar-coauthor">Participant email</label>
            <div className="calendar-modal-coauthor-input">
                <input ref={inputRef} id="calendar-coauthor" type="email" value={draft.email}
                    onChange={(event) => onDraftChange({ ...draft, email: event.target.value })}
                    onKeyDown={(event) => {
                        // Enter adds the person instead of saving the form.
                        if (event.key !== 'Enter' || !draft.email.trim()) return;
                        event.preventDefault();
                        onAdd();
                    }}
                    aria-invalid={Boolean(error)} placeholder="name@example.com" />
                <ViewSelect label="Participant role" value={draft.role}
                    onChange={(role) => onDraftChange({ ...draft, role })} options={ROLE_OPTIONS} />
                <button type="button" aria-label="Add participant" onClick={onAdd}>
                    <ButtonIcon name="check" size={20} />
                </button>
            </div>
            {error && <small className="calendar-modal-error">{error}</small>}
            {participants.length > 0 && (
                <ul className="calendar-modal-coauthor-list">
                    {participants.map((person) => (
                        <li key={person.email}>
                            <div>
                                <Person name={person.name} email={person.email} avatar={person.avatar}
                                    note={person.status === 'pending' ? 'invited' : ''} />
                                <ViewSelect label={`Role of ${person.email}`} value={person.role ?? 'viewer'}
                                    onChange={(role) => onChange(participants.map((item) =>
                                        item.email === person.email ? { ...item, role } : item))}
                                    options={ROLE_OPTIONS} />
                            </div>
                            <button type="button" aria-label={`Remove ${person.email}`}
                                onClick={() => onChange(participants.filter((item) => item.email !== person.email))}>
                                &times;
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
