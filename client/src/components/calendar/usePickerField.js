import { useId, useRef, useState } from 'react';

// Behaviour shared by the time and date fields: the value is only picked in a popup below, never typed.
// onStep(key) handles the arrow and page keys. onChange is called once the value is chosen (also the same one again),
// not for every step.
export function usePickerField({ value, onChange, onStep, stepKeys }) {
    const id = useId();
    const [open, setOpen] = useState(false);
    // The value reached with the keys and not confirmed yet; null while there is none.
    const [draft, setDraft] = useState(null);

    const wasOpenRef = useRef(false);

    const close = () => {
        setOpen(false);
        setDraft(null);
    };

    const choose = (nextValue) => {
        close();
        onChange(nextValue);
    };

    const commit = () => (draft === null ? close() : choose(draft));

    const handleKeyDown = (event) => {
        if (stepKeys.includes(event.key) || (event.key === ' ' && !open)) {
            event.preventDefault();
            if (open) onStep(event.key);
            else setOpen(true);
            return;
        }
        if (!open) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            commit();
        }
        if (event.key === 'Escape') {
            // Closes only the popup, not the window around it.
            event.preventDefault();
            event.stopPropagation();
            close();
        }
    };

    return {
        id,
        popupId: `${id}-popup`,
        open,
        value: draft ?? value,
        setDraft,
        choose,
        inputProps: {
            readOnly: true,
            onFocus: () => setOpen(true),
            // Focus opens the popup before the click comes, so the click looks at how it was when the mouse went down.
            onMouseDown: () => {
                wasOpenRef.current = open;
            },
            onClick: () => {
                if (wasOpenRef.current) commit();
                else setOpen(true);
                wasOpenRef.current = false;
            },
            onBlur: commit,
            onKeyDown: handleKeyDown,
        },
    };
}
