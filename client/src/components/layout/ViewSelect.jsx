import { useEffect, useId, useRef, useState } from 'react';
import './ViewSelect.css';

export default function ViewSelect({ value, onChange, options, label = 'Calendar view' }) {
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const listRef = useRef(null);
    const listId = useId();

    const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
    const selected = options[selectedIndex];

    const openList = () => {
        setActiveIndex(selectedIndex);
        setOpen(true);
    };

    const closeList = () => {
        setOpen(false);
        buttonRef.current?.focus();
    };

    const choose = (index) => {
        onChange(options[index].value);
        closeList();
    };

    useEffect(() => {
        if (open) {
            listRef.current?.focus();
        }
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;

        const handlePointerDown = (e) => {
            if (!rootRef.current?.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handlePointerDown);
        return () => document.removeEventListener('mousedown', handlePointerDown);
    }, [open]);

    const handleButtonKeyDown = (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openList();
        }
    };

    const handleListKeyDown = (e) => {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setActiveIndex((index) => (index + 1) % options.length);
                break;
            case 'ArrowUp':
                e.preventDefault();
                setActiveIndex((index) => (index - 1 + options.length) % options.length);
                break;
            case 'Home':
                e.preventDefault();
                setActiveIndex(0);
                break;
            case 'End':
                e.preventDefault();
                setActiveIndex(options.length - 1);
                break;
            case 'Enter':
            case ' ':
                e.preventDefault();
                choose(activeIndex);
                break;
            case 'Escape':
                e.preventDefault();
                closeList();
                break;
            case 'Tab':
                setOpen(false);
                break;
            default:
                break;
        }
    };

    return (
        <div className="view-select" ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className="view-select-button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-label={`${label}: ${selected.label}`}
                onClick={() => (open ? closeList() : openList())}
                onKeyDown={handleButtonKeyDown}
            >
                {selected.label}
                <svg className="view-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                    aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                </svg>
            </button>

            {open && (
                <ul
                    ref={listRef}
                    id={listId}
                    className="view-select-list"
                    role="listbox"
                    tabIndex={-1}
                    aria-label={label}
                    aria-activedescendant={`${listId}-${activeIndex}`}
                    onKeyDown={handleListKeyDown}
                >
                    {options.map((option, index) => (
                        <li
                            key={option.value}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={option.value === value}
                            className={`view-select-option ${index === activeIndex ? 'is-active' : ''} ${
                                option.value === value ? 'is-selected' : ''
                            }`}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => choose(index)}
                        >
                            {option.label}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
