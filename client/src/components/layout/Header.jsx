import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { updateRegion } from '../../api/auth';
import ViewSelect from './ViewSelect';
import './Header.css';

const VIEW_OPTIONS = [
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
];

function Chevron({ direction }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={direction === 'left' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
        </svg>
    );
}

const REGIONS = [
    { value: 'UA', label: 'Ukraine' },
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'CA', label: 'Canada' },
    { value: 'PL', label: 'Poland' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
];

export default function Header({
    title,
    view,
    onViewChange,
    onPrev,
    onNext,
    onToday,
    onCreateEvent,
    search = '',
    onSearchChange,
    isMenuOpen = false,
    onMenuClick,
}) {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const profileRef = useRef(null);
    const name = user?.fullName || 'Your Name';
    const login = user?.login || 'username';
    const initial = name.trim().charAt(0).toUpperCase();

    useEffect(() => {
        if (!profileMenuOpen) return undefined;
        const handlePointerDown = (event) => {
            if (!profileRef.current?.contains(event.target)) setProfileMenuOpen(false);
        };
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') setProfileMenuOpen(false);
        };
        document.addEventListener('mousedown', handlePointerDown);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [profileMenuOpen]);

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            navigate('/login', { replace: true });
        } finally {
            setLoggingOut(false);
            setProfileMenuOpen(false);
        }
    };

    return (
        <header className="header">
            <button
                type="button"
                className="header-menu-button"
                onClick={onMenuClick}
                aria-label="Open menu"
                aria-expanded={isMenuOpen}
                aria-controls="app-sidebar"
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>

            <div className="header-period">
                <h1 className="header-title" aria-live="polite">{title}</h1>
                <div className="header-nav">
                    <button type="button" className="header-today-button" onClick={onToday}>
                        Today
                    </button>
                    <button type="button" className="header-nav-button" onClick={onPrev}
                        aria-label={`Previous ${view}`}>
                        <Chevron direction="left" />
                    </button>
                    <button type="button" className="header-nav-button" onClick={onNext}
                        aria-label={`Next ${view}`}>
                        <Chevron direction="right" />
                    </button>
                </div>
            </div>

            <input
                type="search"
                className="header-search"
                placeholder="Search events"
                aria-label="Search events"
                value={search}
                onChange={(event) => onSearchChange?.(event.target.value)}
            />

            <ViewSelect value={view} onChange={onViewChange} options={VIEW_OPTIONS} />

            <button type="button" className="header-create-button" onClick={onCreateEvent}
                title="Create event (Ctrl+Alt+N)">
                + Create event
            </button>

            <div className="header-profile" ref={profileRef}>
                <button type="button" className="header-profile-trigger"
                    aria-label={`Account menu for ${name}`} aria-expanded={profileMenuOpen}
                    onClick={() => setProfileMenuOpen((open) => !open)}>
                    <span className="header-profile-text">
                        <span className="header-profile-name">{name}</span>
                        <span className="header-profile-login">@{login}</span>
                    </span>
                    <span className="header-avatar" aria-hidden="true">{initial}</span>
                </button>
                {profileMenuOpen && (
                    <div className="header-profile-menu">
                        <label className="header-region-setting">
                            <span>National holiday region</span>
                            <select value={user?.region ?? 'UA'}
                                onChange={(event) => updateRegion(event.target.value)}>
                                {REGIONS.map((region) => (
                                    <option key={region.value} value={region.value}>{region.label}</option>
                                ))}
                            </select>
                        </label>
                        <button type="button" onClick={handleLogout} disabled={loggingOut}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                aria-hidden="true">
                                <path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
                            </svg>
                            {loggingOut ? 'Logging out...' : 'Log out'}
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}