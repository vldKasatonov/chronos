import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { updateRegion } from '../../api/auth';
import { resolveCalendarId } from '../../api/calendars';
import useRegionOptions from '../../hooks/useRegionOptions';
import usePendingInvitationCount from '../../hooks/usePendingInvitationCount';
import SearchSelect from '../SearchSelect';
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

const searchDateFormatter = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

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
    searchResults = [],
    searchLoading = false,
    searchResultCount = 0,
    searchPage = 1,
    searchPageCount = 1,
    onSearchPageChange,
    onSearchResult,
    calendars = [],
    isMenuOpen = false,
    onMenuClick,
}) {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [savingRegion, setSavingRegion] = useState(false);
    const regionOptions = useRegionOptions(user?.region ?? 'UA');
    const profileRef = useRef(null);
    const searchInputRef = useRef(null);
    const unreadNotifications = usePendingInvitationCount();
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

    const handleRegionChange = async (region) => {
        setSavingRegion(true);
        try {
            await updateRegion(region);
            setProfileMenuOpen(false);
        } catch {
            // The request error is already shown as a toast; the old region stays selected.
        } finally {
            setSavingRegion(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            navigate('/sign-in', { replace: true });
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

            <div className="header-search-container"
                onFocusCapture={() => setSearchOpen(true)}
                onBlurCapture={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false);
                }}>
                <input
                    ref={searchInputRef}
                    type="search"
                    className="header-search"
                    placeholder="Search events"
                    aria-label="Search events"
                    aria-controls="header-search-results"
                    aria-expanded={Boolean(search.trim()) && searchOpen}
                    value={search}
                    onChange={(event) => onSearchChange?.(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Escape') setSearchOpen(false);
                    }}
                />
                {search.trim() && (
                    <button
                        type="button"
                        className="header-search-clear"
                        aria-label="Clear search"
                        title="Clear search"
                        onClick={() => {
                            onSearchChange?.('');
                            setSearchOpen(true);
                            searchInputRef.current?.focus();
                        }}
                    >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path d="m4 4 8 8m0-8-8 8" />
                        </svg>
                    </button>
                )}
                {search.trim() && searchOpen && (
                    <section className="header-search-results" id="header-search-results"
                        aria-label="Event search results">
                        {searchLoading ? (
                            <p className="header-search-message" role="status">Searching events...</p>
                        ) : searchResultCount === 0 ? (
                            <p className="header-search-message" role="status">No events found.</p>
                        ) : (
                            <>
                                <ul>
                                    {searchResults.map((event) => {
                                        const calendarId = resolveCalendarId(event.calendarId, calendars);
                                        const calendar = calendars.find((item) => item.id === calendarId);
                                        return (
                                            <li key={event.id}>
                                                <button type="button" onClick={() => onSearchResult?.(event)}>
                                                    <span className="header-search-event-title">{event.title}</span>
                                                    <span className="header-search-event-meta">
                                                        {searchDateFormatter.format(new Date(`${event.date}T00:00:00`))}
                                                        <span aria-hidden="true">·</span>
                                                        {calendar?.name ?? 'Main'}
                                                    </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                                {searchPageCount > 1 && (
                                    <footer className="header-search-pagination">
                                        <button type="button" onClick={() => onSearchPageChange?.(searchPage - 1)}
                                            disabled={searchPage <= 1} aria-label="Previous search results page">
                                            Previous
                                        </button>
                                        <span>Page {searchPage} of {searchPageCount}</span>
                                        <button type="button" onClick={() => onSearchPageChange?.(searchPage + 1)}
                                            disabled={searchPage >= searchPageCount} aria-label="Next search results page">
                                            Next
                                        </button>
                                    </footer>
                                )}
                            </>
                        )}
                    </section>
                )}
            </div>

            <ViewSelect value={view} onChange={onViewChange} options={VIEW_OPTIONS} />

            <button
                type="button"
                className="header-notifications-button"
                onClick={() => navigate('/notifications')}
                aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} pending` : ''}`}
                title="Notifications"
            >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
                    <path d="M10 21h4" />
                </svg>
                {unreadNotifications > 0 && (
                    <span>{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>
                )}
            </button>

            <button type="button" className="header-create-button" onClick={onCreateEvent}
                title="Create event (N or Alt+N)" aria-keyshortcuts="N Alt+N">
                + Create event
            </button>

            <div className="header-profile" ref={profileRef}>
                <button type="button" className="header-profile-trigger"
                    aria-label={`Account menu for ${name}`} aria-expanded={profileMenuOpen}
                    onClick={() => setProfileMenuOpen((open) => !open)}>
                    <span className="header-profile-text">
                        <span className="header-profile-name" title={name}>{name}</span>
                        <span className="header-profile-login" title={`@${login}`}>@{login}</span>
                    </span>
                    <span className="header-avatar" title={`${name} (@${login})`} aria-hidden="true">{initial}</span>
                </button>
                {profileMenuOpen && (
                    <div className="header-profile-menu">
                        <div className="header-region-setting">
                            <SearchSelect compact label="Country" name="profile-region"
                                value={user?.region ?? 'UA'} options={regionOptions} disabled={savingRegion}
                                emptyText="No countries found" onChange={handleRegionChange} />
                        </div>
                        <button type="button" onClick={() => navigate('/profile')}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                aria-hidden="true">
                                <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c0-3.6 3.2-5.5 7.5-5.5s7.5 1.9 7.5 5.5" />
                            </svg>
                            Profile settings
                        </button>
                        <button type="button" onClick={handleLogout} disabled={loggingOut}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                aria-hidden="true">
                                <path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
                            </svg>
                            {loggingOut ? 'Signing out...' : 'Sign out'}
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}