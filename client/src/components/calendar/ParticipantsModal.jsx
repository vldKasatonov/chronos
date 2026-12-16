import { useState } from 'react';
import { getCurrentUser } from '../../api/auth';
import { getFieldErrors } from '../../api/errors';
import { addInvitees, eventFormErrorsFromApi, hasSamePeople } from './EventFormUtils';
import InviteParticipants from './InviteParticipants';
import ModalFrame from './ModalFrame';
import './EventForm.css';

// The people of a saved arrangement, edited apart from the arrangement itself.
// onSave receives the new list; nothing is sent before that.
export default function ParticipantsModal({ event, onSave, onClose }) {
    const [attendees, setAttendees] = useState(event.attendees);
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const canSave = Boolean(email.trim()) || !hasSamePeople(event.attendees, attendees);

    const withTypedEmail = () => addInvitees(attendees, email, getCurrentUser()?.email);

    const invite = () => {
        const next = withTypedEmail();
        const message = email.trim() ? next.error : 'Enter an email address';
        setError(message);
        if (message) return;
        setAttendees(next.attendees);
        setEmail('');
    };

    // A rejected onSave (request error, shown as a toast) leaves the window open for another try.
    const submit = async (submitEvent) => {
        submitEvent.preventDefault();
        if (saving || !canSave) return;
        const next = withTypedEmail();
        setError(next.error);
        if (next.error) return;
        setSaving(true);
        try {
            await onSave(next.attendees);
        } catch (requestError) {
            setError(eventFormErrorsFromApi(getFieldErrors(requestError)).inviteEmail ?? '');
            setSaving(false);
        }
    };

    return (
        <ModalFrame title="Edit participants" onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <InviteParticipants
                    attendees={attendees}
                    email={email}
                    invitedEmails={event.attendees.map((attendee) => attendee.email)}
                    error={error}
                    onEmailChange={(value) => {
                        setEmail(value);
                        setError('');
                    }}
                    onInvite={invite}
                    onRemove={(removed) => setAttendees(attendees.filter((item) => item.email !== removed))}
                />
                <footer className="event-form-actions">
                    <button type="submit" className="event-form-submit" disabled={saving || !canSave}>
                        {saving ? 'Saving...' : 'Save changes'}
                    </button>
                </footer>
            </form>
        </ModalFrame>
    );
}
