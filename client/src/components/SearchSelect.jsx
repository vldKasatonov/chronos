import { useEffect, useRef, useState } from 'react';
import { filterOptions } from './searchSelectUtils';
import './SearchSelect.css';

// A select with a search field whose list always opens below the field and stays short.
// onChange receives the chosen value.
export default function SearchSelect({
    label, name, value, onChange, options, error, hint, disabled = false,
    emptyText = 'Nothing found', placeholder = 'Search...',
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const listRef = useRef(null);

    const listId = `${name}-listbox`;
    const optionId = (index) => `${name}-option-${index}`;
    const selected = options.find((option) => option.value === value);
    const filtered = open ? filterOptions(options, query) : options;
    const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined;

    useEffect(() => {
        // The list may open below the visible part of a window.
        if (open) listRef.current?.scrollIntoView({ block: 'nearest' });
    }, [open]);

    useEffect(() => {
        if (!open) return;
        listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }, [open, activeIndex]);

    const openList = () => {
        if (open || disabled) return;
        setQuery('');
        setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
        setOpen(true);
    };

    const closeList = () => {
        setOpen(false);
        setQuery('');
    };

    const choose = (option) => {
        closeList();
        if (option.value !== value) onChange(option.value);
    };

    const handleKeyDown = (event) => {
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();
                if (!open) {
                    openList();
                    return;
                }
                const step = event.key === 'ArrowDown' ? 1 : -1;
                setActiveIndex((index) => Math.min(Math.max(index + step, 0), filtered.length - 1));
                return;
            }
            case 'Enter':
                if (!open) return;
                event.preventDefault();
                if (filtered[activeIndex]) choose(filtered[activeIndex]);
                return;
            case 'Escape':
                if (!open) return;
                // Closes only the list, not a menu around it.
                event.preventDefault();
                event.stopPropagation();
                closeList();
                return;
            case 'Tab':
                closeList();
                return;
            default:
        }
    };

    const fieldClass = [
        'search-select',
        'form-field',
        error ? 'form-field-error' : '',
    ].filter(Boolean).join(' ');

    return (
        <div className={fieldClass}>
            <label htmlFor={name} className="form-label">{label}</label>
            <div className="search-select-control">
                <input
                    id={name}
                    name={name}
                    type="text"
                    role="combobox"
                    className="search-select-input"
                    value={open ? query : selected?.label ?? value ?? ''}
                    placeholder={selected?.label ?? placeholder}
                    disabled={disabled}
                    autoComplete="off"
                    spellCheck={false}
                    aria-autocomplete="list"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-activedescendant={open && filtered[activeIndex] ? optionId(activeIndex) : undefined}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    onFocus={openList}
                    onClick={openList}
                    onBlur={closeList}
                    onKeyDown={handleKeyDown}
                    onChange={(event) => {
                        if (!open) openList();
                        setQuery(event.target.value);
                        setActiveIndex(0);
                    }}
                />
                <svg className="search-select-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="m4 6 4 4 4-4" />
                </svg>
                {open && (
                    <ul id={listId} ref={listRef} role="listbox" aria-label={label} className="search-select-list"
                        // Keeps focus in the field, so a click picks the option instead of closing the list first.
                        onMouseDown={(event) => event.preventDefault()}>
                        {filtered.length === 0 && (
                            <li className="search-select-empty">{emptyText}</li>
                        )}
                        {filtered.map((option, index) => (
                            <li
                                key={option.value}
                                id={optionId(index)}
                                role="option"
                                aria-selected={option.value === value}
                                className={`search-select-option${index === activeIndex ? ' search-select-option-active' : ''}`}
                                onMouseEnter={() => setActiveIndex(index)}
                                onClick={() => choose(option)}
                            >
                                {option.label}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            {hint && (
                <span id={`${name}-hint`} className="form-hint-text">{hint}</span>
            )}
            {error && (
                <span id={`${name}-error`} role="alert" className="form-error-text">{error}</span>
            )}
        </div>
    );
}
