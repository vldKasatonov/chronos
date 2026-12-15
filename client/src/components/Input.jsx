import { useState } from 'react';
import './Input.css';

function EyeIcon({ crossed }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {crossed && <path d="m3 3 18 18" />}
        </svg>
    );
}

export default function Input({
    label,
    name,
    type = 'text',
    value,
    onChange,
    error,
    autoComplete,
    placeholder,
    disabled = false,
}) {
    const [passwordVisible, setPasswordVisible] = useState(false);
    const isPassword = type === 'password';

    return (
        <div className={`form-field ${error ? 'form-field-error' : ''}`}>
            <label htmlFor={name} className="form-label">{label}</label>
            <div className="form-input-control">
                <input
                    id={name}
                    name={name}
                    type={isPassword && passwordVisible ? 'text' : type}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    disabled={disabled}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${name}-error` : undefined}
                    className={`form-input${isPassword ? ' form-input-with-toggle' : ''}`}
                />
                {isPassword && (
                    // The password is shown only while the eye is held down (mouse, touch, or Space/Enter).
                    <button
                        type="button"
                        className="form-password-toggle"
                        aria-label="Hold to show password"
                        aria-controls={name}
                        title="Hold to show password"
                        onPointerDown={(event) => {
                            // Keeps focus in the field and the pointer on the button until it is released.
                            event.preventDefault();
                            event.currentTarget.setPointerCapture?.(event.pointerId);
                            setPasswordVisible(true);
                        }}
                        onPointerUp={() => setPasswordVisible(false)}
                        onPointerCancel={() => setPasswordVisible(false)}
                        onLostPointerCapture={() => setPasswordVisible(false)}
                        onContextMenu={(event) => event.preventDefault()}
                        onKeyDown={(event) => {
                            if (event.key !== ' ' && event.key !== 'Enter') return;
                            event.preventDefault();
                            setPasswordVisible(true);
                        }}
                        onKeyUp={(event) => {
                            if (event.key === ' ' || event.key === 'Enter') setPasswordVisible(false);
                        }}
                        onBlur={() => setPasswordVisible(false)}
                    >
                        <EyeIcon crossed={passwordVisible} />
                    </button>
                )}
            </div>
            {error && (
                <span id={`${name}-error`} role="alert" className="form-error-text">
                    {error}
                </span>
            )}
        </div>
    );
}
