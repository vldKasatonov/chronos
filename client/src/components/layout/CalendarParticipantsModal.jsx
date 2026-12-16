import { useEffect, useRef, useState } from 'react';
import { getCurrentUser } from '../../api/auth';
import { addParticipant, getCalendarParticipants, planParticipantChanges } from '../../api/calendars';
import CalendarModalFrame from './CalendarModalFrame';
import CalendarParticipants from './CalendarParticipants';

// The people of a saved calendar, edited apart from the calendar itself.
// onSave receives the new list; nothing is sent before that.
export default function CalendarParticipantsModal({ calendar, onSave, onClose }) {
    const [participants, setParticipants] = useState(() => getCalendarParticipants(calendar));
    const [draft, setDraft] = useState({ email: '', role: 'viewer' });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const inputRef = useRef(null);
    const canSave = Boolean(draft.email.trim())
        || planParticipantChanges(getCalendarParticipants(calendar), participants).length > 0;

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    const add = () => {
        const next = addParticipant(participants, draft, getCurrentUser()?.email);
        setError(next.error);
        if (next.error) return null;
        setParticipants(next.participants);
        setDraft((current) => ({ ...current, email: '' }));
        return next.participants;
    };

    const submit = async (event) => {
        event.preventDefault();
        if (saving || !canSave) return;
        // An email that is typed but not added yet is saved too.
        const wanted = draft.email.trim() ? add() : participants;
        if (!wanted) return;
        setSaving(true);
        try {
            await onSave(wanted);
        } catch {
            // The request error is shown as a toast, the window stays open for another try.
            setSaving(false);
        }
    };

    return (
        <CalendarModalFrame title="Edit participants" submitLabel="Save" canSave={canSave} saving={saving}
            onSubmit={submit} onClose={onClose}>
            <CalendarParticipants participants={participants} draft={draft} error={error} inputRef={inputRef}
                onDraftChange={(next) => {
                    setDraft(next);
                    setError('');
                }}
                onAdd={add} onChange={setParticipants} />
        </CalendarModalFrame>
    );
}
