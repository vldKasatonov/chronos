import { useEffect, useRef } from 'react';
import './PickerField.css';

// The label, the read-only field with its icon and the popup (children) of usePickerField.
// hideLabel: the form shows the label itself, the field only has it for screen readers.
export default function PickerField({ field, label, hideLabel = false, error, icon, inputProps, children }) {
    const popupRef = useRef(null);
    const { id, popupId, open } = field;

    useEffect(() => {
        // The popup may open below the visible part of the window.
        if (open) popupRef.current?.scrollIntoView({ block: 'nearest' });
    }, [open]);

    return (
        <div className="event-form-field">
            {!hideLabel && <label htmlFor={id}>{label}</label>}
            <div className="picker-field">
                <input
                    id={id}
                    type="text"
                    role="combobox"
                    aria-label={hideLabel ? label : undefined}
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    aria-controls={open ? popupId : undefined}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    {...inputProps}
                    {...field.inputProps}
                />
                <svg className="picker-field-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">{icon}</svg>
                {open && (
                    <div ref={popupRef} className="picker-field-popup"
                        // Keeps focus in the field, so a click inside does not close the popup first.
                        onMouseDown={(event) => event.preventDefault()}>
                        {children}
                    </div>
                )}
            </div>
            {error && <small id={`${id}-error`} className="event-form-error">{error}</small>}
        </div>
    );
}
