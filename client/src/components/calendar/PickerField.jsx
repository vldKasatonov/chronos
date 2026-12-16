import { useEffect, useRef } from 'react';
import './PickerField.css';

export default function PickerField({ field, label, hideLabel = false, error, icon, inputProps, children }) {
    const popupRef = useRef(null);
    const { id, popupId, open } = field;

    useEffect(() => {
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
                        onMouseDown={(event) => event.preventDefault()}>
                        {children}
                    </div>
                )}
            </div>
            {error && <small id={`${id}-error`} className="event-form-error">{error}</small>}
        </div>
    );
}
