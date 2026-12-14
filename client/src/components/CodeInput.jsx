import { useEffect, useRef, useState } from 'react';
import './Input.css';
import './CodeInput.css';
import { cleanCode } from './codeInputUtils';

const toCells = (value, length) => Array.from({ length }, (_, index) => value[index] ?? '');

/**
 * A code typed one digit per box. `value` is the whole code as a string; `onChange` gets the new string.
 * Typing moves to the next box, Backspace to the previous one, and pasting (or a phone's code autofill)
 * fills the boxes from the one in focus.
 */
export default function CodeInput({ label, name, value, onChange, error, length = 6, hideLabel = false }) {
    const inputsRef = useRef([]);
    // The boxes themselves, so a gap in the middle stays where it is (the value alone has no gaps).
    const [digits, setDigits] = useState(() => toCells(value, length));
    if (digits.join('') !== value || digits.length !== length) {
        // The value was changed from outside (for example cleared): show it as it is.
        setDigits(toCells(value, length));
    }
    // The same boxes for the event handlers: a focus change right after typing already sees the new digits.
    const cellsRef = useRef(digits);
    useEffect(() => { cellsRef.current = digits; }, [digits]);

    const focusBox = (index) => {
        const box = inputsRef.current[Math.max(0, Math.min(length - 1, index))];
        box?.focus();
        box?.select();
    };

    const update = (next) => {
        cellsRef.current = next;
        setDigits(next);
        onChange(next.join(''));
    };

    // Writes `text` into the boxes starting at `start` and moves the focus after it.
    const fill = (start, text) => {
        const typed = cleanCode(text, length - start);
        if (!typed) return;
        const next = cellsRef.current.slice();
        typed.split('').forEach((digit, offset) => { next[start + offset] = digit; });
        update(next);
        focusBox(start + typed.length);
    };

    const handleKeyDown = (event, index) => {
        const plainKey = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
        if (plainKey) {
            // A digit always replaces what is in the box and moves on, wherever the caret or selection is;
            // any other character is ignored. (Phone keyboards that send no key go through onChange.)
            event.preventDefault();
            if (/\d/.test(event.key)) fill(index, event.key);
        } else if (event.key === 'Backspace') {
            event.preventDefault();
            const next = cellsRef.current.slice();
            if (next[index]) {
                next[index] = '';
            } else if (index > 0) {
                next[index - 1] = '';
                focusBox(index - 1);
            }
            update(next);
        } else if (event.key === 'Delete') {
            event.preventDefault();
            const next = cellsRef.current.slice();
            next[index] = '';
            update(next);
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            focusBox(index - 1);
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            focusBox(index + 1);
        } else if (event.key === 'Home') {
            event.preventDefault();
            focusBox(0);
        } else if (event.key === 'End') {
            event.preventDefault();
            focusBox(length - 1);
        }
    };

    // A box is filled left to right: a click on an empty box past the first gap goes to that gap.
    const handleFocus = (index) => {
        const firstEmpty = cellsRef.current.indexOf('');
        if (firstEmpty !== -1 && index > firstEmpty && !cellsRef.current[index]) {
            focusBox(firstEmpty);
        } else {
            inputsRef.current[index]?.select();
        }
    };

    const describedBy = error ? `${name}-error` : undefined;

    return (
        <div className={`form-field code-input-field ${error ? 'form-field-error' : ''}`}>
            {/* hideLabel: the text around already says what goes here; screen readers still hear the label. */}
            <label htmlFor={name} className={hideLabel ? 'visually-hidden' : 'form-label'} id={`${name}-label`}>
                {label}
            </label>
            <div className="code-input" role="group" aria-labelledby={`${name}-label`}>
                {digits.map((digit, index) => (
                    <input
                        key={index}
                        ref={(element) => { inputsRef.current[index] = element; }}
                        id={index === 0 ? name : undefined}
                        name={index === 0 ? name : undefined}
                        className="code-input-box"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete={index === 0 ? 'one-time-code' : 'off'}
                        value={digit}
                        aria-label={`Digit ${index + 1} of ${length}`}
                        aria-invalid={Boolean(error)}
                        aria-describedby={describedBy}
                        // Reached by phone keyboards and by a code autofill, which can bring all digits at once.
                        onChange={(event) => {
                            const typed = event.target.value;
                            if (!typed) {
                                update(Object.assign(cellsRef.current.slice(), { [index]: '' }));
                                return;
                            }
                            // A box that already had a digit gets the new one, wherever the caret was.
                            fill(index, typed.length === 2 && digit && typed.includes(digit)
                                ? typed.replace(digit, '') || digit
                                : typed);
                        }}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        onFocus={() => handleFocus(index)}
                        // A second click on the box in focus would put a caret in it: keep the digit selected.
                        onMouseUp={(event) => {
                            event.preventDefault();
                            event.currentTarget.select();
                        }}
                        onPaste={(event) => {
                            event.preventDefault();
                            fill(index, event.clipboardData.getData('text'));
                        }}
                    />
                ))}
            </div>
            {error && (
                <span id={`${name}-error`} role="alert" className="form-error-text">
                    {error}
                </span>
            )}
        </div>
    );
}
