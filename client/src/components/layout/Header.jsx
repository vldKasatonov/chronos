import { getCurrentUser } from '../../api/auth';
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
    const user = getCurrentUser();
    const name = user?.fullName || 'Your Name';
    const login = user?.login || 'username';
    const initial = name.trim().charAt(0).toUpperCase();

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

            <button type="button" className="header-create-button" onClick={onCreateEvent}>
                + Create event
            </button>

            <div className="header-profile">
                <div className="header-profile-text">
                    <span className="header-profile-name">{name}</span>
                    <span className="header-profile-login">@{login}</span>
                </div>
                <span className="header-avatar" role="img" aria-label={`${name}, @${login}`}>
                    {initial}
                </span>
            </div>
        </header>
    );
}