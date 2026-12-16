import { useEffect, useRef, useState } from 'react';
import { EVENT_COLORS } from '../../utils/eventColors';
import { addParticipant } from '../../api/calendars';
import { getCurrentUser } from '../../api/auth';
import { getFieldErrors } from '../../api/errors';
import { FIELD_LIMITS } from '../../utils/fieldLimits';
import CalendarModalFrame from './CalendarModalFrame';
import CalendarParticipants from './CalendarParticipants';

// People are invited here only to a new calendar, later they are edited apart from it: see CalendarParticipantsModal.
// The national holidays calendar has only a color to choose: the rest of it is the same for everyone.
export default function CalendarModal({ calendar = null, onSave, onClose }) {
    const isHolidays = calendar?.type === 'holidays';
    const [name, setName] = useState(calendar?.name ?? '');
    const [description, setDescription] = useState(calendar?.description ?? '');
    const [color, setColor] = useState(calendar?.color ?? 'blue');
    const [participants, setParticipants] = useState([]);
    const [draft, setDraft] = useState({ email: '', role: 'viewer' });
    const [participantError, setParticipantError] = useState('');
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    // A saved calendar has something to save only after a real change.
    const canSave = !calendar
        || name.trim() !== calendar.name
        || description.trim() !== calendar.description
        || color !== calendar.color;
    const inputRef = useRef(null);
    const submittingRef = useRef(false);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    const submit = async (event) => {
        event.preventDefault();
        if (submittingRef.current || !canSave) return;
        if (!name.trim()) {
            setErrors({ name: 'Enter a calendar name' });
            inputRef.current?.focus();
            return;
        }
        submittingRef.current = true;
        setSaving(true);
        try {
            await onSave(isHolidays ? { color } : {
                name: name.trim(),
                description: description.trim(),
                color,
                participants,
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

    const addTyped = () => {
        const next = addParticipant(participants, draft, getCurrentUser()?.email);
        setParticipantError(next.error);
        if (next.error) return;
        setParticipants(next.participants);
        setDraft((current) => ({ ...current, email: '' }));
    };

    return (
        <CalendarModalFrame
            title={isHolidays ? `Edit ${calendar.name}` : calendar ? 'Edit calendar' : 'Create calendar'}
            submitLabel={calendar ? 'Save' : 'Create'}
            canSave={canSave} saving={saving} onSubmit={submit} onClose={onClose}>
            {!isHolidays && (
                <>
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
                </>
            )}
            <fieldset className="calendar-modal-colors">
                <legend>Calendar color</legend>
                {Object.entries(EVENT_COLORS).map(([name, colors]) => (
                    <label key={name}>
                        <input type="radio" name="calendarColor" value={name} aria-label={name} checked={color === name}
                            onChange={() => setColor(name)} />
                        <span style={{ background: colors.bg }} />
                    </label>
                ))}
            </fieldset>
            {!calendar && (
                <CalendarParticipants participants={participants} draft={draft} error={participantError}
                    onDraftChange={(next) => {
                        setDraft(next);
                        setParticipantError('');
                    }}
                    onAdd={addTyped} onChange={setParticipants} />
            )}
        </CalendarModalFrame>
    );
}
