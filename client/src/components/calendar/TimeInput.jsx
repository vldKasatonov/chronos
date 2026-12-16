import { Fragment, useEffect, useRef } from 'react';
import PickerField from './PickerField';
import { MINUTES, getEndOptions, getTimeIndex, pickHour } from './timeInputUtils';
import { usePickerField } from './usePickerField';

// Arrows move by a minute, Page Up and Page Down by an hour.
const STEPS = { ArrowDown: 1, ArrowUp: -1, PageDown: 60, PageUp: -60 };
const STEP_KEYS = Object.keys(STEPS);

// A 24-hour time field: pick the hour, then the minutes. value is "HH:mm" or ''.
// after is the start of the arrangement when the field is its end: only the times after it can be picked.
export default function TimeInput({ label, hideLabel, value, onChange, error, after = '' }) {
    const options = getEndOptions(after);
    const field = usePickerField({
        value,
        onChange,
        stepKeys: STEP_KEYS,
        onStep: (key) => {
            // An empty field starts from the highlighted time.
            const next = field.value ? activeIndex + STEPS[key] : activeIndex;
            field.setDraft(options[Math.min(Math.max(next, 0), options.length - 1)]);
        },
    });
    const activeIndex = getTimeIndex(field.value, options);
    const [activeHour, activeMinute] = options[activeIndex].split(':');

    // The hours go from the start of the arrangement, so the ones after midnight are at the end.
    const hours = [...new Set(options.map((time) => time.slice(0, 2)))].map((hour) => ({
        value: hour,
        isNextDay: Boolean(after) && `${hour}:59` < after,
    }));
    const minutes = MINUTES.map((minute) => ({
        value: minute,
        isBlocked: !options.includes(`${activeHour}:${minute}`),
    }));

    return (
        <PickerField
            field={field}
            label={label}
            hideLabel={hideLabel}
            error={error}
            icon={<><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.25 1.5" /></>}
            inputProps={{ value: field.value, placeholder: 'hh:mm' }}
        >
            <div id={field.popupId} role="dialog" aria-label={label} className="time-popup">
                {/* The hour waits for the minutes: the form must not react to a half-chosen time. */}
                <TimeColumn label="Hour" items={hours} active={activeHour}
                    onPick={(hour) => field.setDraft(pickHour(options, hour, activeMinute))} />
                <TimeColumn label="Min" items={minutes} active={activeMinute}
                    onPick={(minute) => field.choose(`${activeHour}:${minute}`)} />
            </div>
        </PickerField>
    );
}

function TimeColumn({ label, items, active, onPick }) {
    const listRef = useRef(null);
    const isShownRef = useRef(false);

    // Opens with the chosen value in the middle; later scrolls only when the arrow keys leave the visible part.
    useEffect(() => {
        const list = listRef.current;
        const option = list.querySelector('[aria-selected="true"]');
        const top = option.offsetTop;
        const bottom = top + option.offsetHeight;
        if (!isShownRef.current) list.scrollTop = (top + bottom - list.clientHeight) / 2;
        else if (top < list.scrollTop) list.scrollTop = top;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
        isShownRef.current = true;
    }, [active]);

    return (
        <div className="time-column">
            <span className="time-column-title" aria-hidden="true">{label}</span>
            {/* tabIndex: Chrome puts a scrollable list in the Tab order, and Tab must go to the next field. */}
            <ul ref={listRef} role="listbox" tabIndex={-1} aria-label={label} className="time-list">
                {items.map(({ value, isNextDay, isBlocked }, index) => (
                    <Fragment key={value}>
                        {isNextDay && !items[index - 1]?.isNextDay && (
                            <li role="presentation" className="time-list-divider">next day</li>
                        )}
                        <li role="option"
                            aria-label={isNextDay ? `${value} next day` : undefined}
                            aria-selected={value === active}
                            aria-disabled={isBlocked || undefined}
                            onClick={isBlocked ? undefined : () => onPick(value)}>
                            {value}
                        </li>
                    </Fragment>
                ))}
            </ul>
        </div>
    );
}
