import { useId, useRef, useState } from 'react';

export function usePickerField({ value, onChange, onStep, stepKeys }) {
    const id = useId();
    const [open, setOpen] = useState(false);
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
