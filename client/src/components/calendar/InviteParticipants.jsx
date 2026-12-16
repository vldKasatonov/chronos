import { useId, useRef } from 'react';
import ButtonIcon from '../ButtonIcon';
import Person from '../Person';
import AttendeeStatus from './AttendeeStatus';
import './InviteParticipants.css';

// The people of an arrangement: new ones are added by email, everyone can be removed.
// email is the text being typed; invitedEmails are the people who were invited before the form was opened.
export default function InviteParticipants({
    attendees, email, invitedEmails, error, onEmailChange, onInvite, onRemove,
}) {
    const id = useId();
    const inputRef = useRef(null);

    const invite = () => {
        onInvite();
        inputRef.current?.focus();
    };

    return (
        <div className="event-form-field">
            <label htmlFor={id}>Invite participants</label>
            <div className="invite-participants-add">
                <input ref={inputRef} id={id} type="text" inputMode="email" autoComplete="off" value={email}
                    onChange={(event) => onEmailChange(event.target.value)}
                    onKeyDown={(event) => {
                        // Enter adds the person instead of saving the event.
                        if (event.key !== 'Enter' || !email.trim()) return;
                        event.preventDefault();
                        invite();
                    }}
                    aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
                    placeholder="name@example.com" />
                <button type="button" aria-label="Add participant" onClick={invite}>
                    <ButtonIcon name="check" size={20} />
                </button>
            </div>
            {error && <small id={`${id}-error`} className="event-form-error">{error}</small>}
            {attendees.length > 0 && (
                <ul className="invite-participants-list">
                    {attendees.map((attendee) => (
                        <li key={attendee.email}>
                            <Person name={attendee.name} email={attendee.email} avatar={attendee.avatar} />
                            {invitedEmails.includes(attendee.email) && <AttendeeStatus status={attendee.status} />}
                            <button type="button" aria-label={`Remove ${attendee.email}`}
                                onClick={() => onRemove(attendee.email)}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                    strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                                    <path d="M7 7l10 10M17 7 7 17" />
                                </svg>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
