import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AVATARS } from '../data/avatars';
import './AvatarPicker.css';

export default function AvatarPicker({ value, onSelect, onClose }) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const opener = document.activeElement;
        const dialog = dialogRef.current;
        (dialog.querySelector('[aria-pressed="true"]') ?? dialog.querySelector('button')).focus();
        return () => opener?.focus?.();
    }, []);

    const handleKeyDown = (event) => {
        if (event.key === 'Escape') {
            onClose();
            return;
        }
        if (event.key !== 'Tab') return;
        // Tab stays inside the window.
        const buttons = [...dialogRef.current.querySelectorAll('button')];
        const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
        if (document.activeElement !== edge) return;
        event.preventDefault();
        (event.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus();
    };

    return createPortal(
        <div className="avatar-picker-backdrop" onMouseDown={onClose}>
            <div ref={dialogRef} className="avatar-picker scroll-card" role="dialog" aria-modal="true"
                aria-labelledby="avatar-picker-title" onKeyDown={handleKeyDown}
                onMouseDown={(event) => event.stopPropagation()}>
                <header className="avatar-picker-header">
                    <h2 id="avatar-picker-title">Choose an avatar</h2>
                    <button type="button" className="avatar-picker-close" aria-label="Close" onClick={onClose}>
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path d="m4 4 8 8m0-8-8 8" />
                        </svg>
                    </button>
                </header>
                <div className="avatar-picker-grid">
                    {AVATARS.map((item) => (
                        <button key={item.id} type="button" className="avatar-picker-option"
                            aria-pressed={item.id === value} onClick={() => onSelect(item.id)}>
                            <img src={item.src} alt="" />
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>
        </div>,
        document.body
    );
}
