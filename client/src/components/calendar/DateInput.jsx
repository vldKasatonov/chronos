import { useState } from 'react';
import { useToday } from '../../hooks/useToday';
import { toKey } from '../../utils/date';
import MiniCalendar from '../layout/MiniCalendar';
import PickerField from './PickerField';
import { formatDateKey, fromKey, stepDate } from './dateInputUtils';
import { usePickerField } from './usePickerField';

const STEP_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'];

const isTouchScreen = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

// A date field: pick a day in the month. value is "YYYY-MM-DD" or ''.
// Dates before min can't be picked.
// Phones and tablets keep their own date picker, which is easier to use with a finger.
export default function DateInput(props) {
    const [touch] = useState(isTouchScreen);
    return touch ? <NativeDateInput {...props} /> : <PopupDateInput {...props} />;
}

function NativeDateInput({ label, value, onChange, error, min = '' }) {
    // Phones can clear the date, and some let a date before min through: both are ignored.
    const change = ({ target }) => {
        if (target.value && target.value >= min) onChange(target.value);
    };

    return (
        <label className="event-form-field">
            <span>{label}</span>
            <input type="date" value={value} min={min || undefined}
                onChange={change} aria-invalid={Boolean(error)} />
            {error && <small className="event-form-error">{error}</small>}
        </label>
    );
}

function PopupDateInput({ label, value, onChange, error, min = '' }) {
    const today = useToday();
    const field = usePickerField({
        value,
        onChange,
        stepKeys: STEP_KEYS,
        onStep: (key) => {
            const next = toKey(selected ? stepDate(selected, key) : today);
            field.setDraft(next < min ? min : next);
        },
    });
    const selected = fromKey(field.value);

    return (
        <PickerField
            field={field}
            label={label}
            error={error}
            icon={<><rect x="2" y="3" width="12" height="11" rx="2" /><path d="M2 6.5h12M5.25 1.5V4m5.5-2.5V4" /></>}
            inputProps={{ value: formatDateKey(field.value), placeholder: 'Select a date' }}
        >
            {/* The key returns to the month of the date when that date changes. */}
            <MonthPopup
                key={selected ? toKey(selected) : ''}
                id={field.popupId}
                label={label}
                selected={selected}
                initialMonth={selected ?? today}
                min={min}
                onSelectDate={(day) => field.choose(toKey(day))}
            />
        </PickerField>
    );
}

function MonthPopup({ id, label, selected, initialMonth, min, onSelectDate }) {
    const [month, setMonth] = useState(initialMonth);
    const move = (amount) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));

    const isFirstMonth = toKey(new Date(month.getFullYear(), month.getMonth(), 1)) <= min;

    // aria-disabled, not disabled: a click on a disabled button would take the focus and close the popup.
    // Not in the Tab order: focus stays in the field, where the arrow keys change the date.
    return (
        <div id={id} role="dialog" aria-label={label} className="date-popup">
            <button type="button" tabIndex={-1} className="date-popup-arrow is-previous"
                aria-label="Previous month" aria-disabled={isFirstMonth || undefined}
                onClick={isFirstMonth ? undefined : () => move(-1)}>
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m10 4-4 4 4 4" /></svg>
            </button>
            <button type="button" tabIndex={-1} className="date-popup-arrow is-next"
                aria-label="Next month" onClick={() => move(1)}>
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg>
            </button>
            <MiniCalendar date={selected} month={month} onSelectDate={onSelectDate} dayTabIndex={-1} min={min} />
        </div>
    );
}
