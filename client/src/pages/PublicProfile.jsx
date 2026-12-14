import { Link, useNavigate, useParams } from 'react-router-dom';
import { getPublicUserProfile } from '../api/auth';
import { getSharedProfileData } from '../api/calendar';
import FloatingDots from '../components/FloatingDots';
import { useAuth } from '../context/AuthContext.js';
import './PublicProfile.css';

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const CATEGORY_LABELS = {
    meeting: 'Meeting',
    reminder: 'Reminder',
    task: 'Task',
};

export default function PublicProfile() {
    const { login } = useParams();
    const navigate = useNavigate();
    const { user: currentUser } = useAuth();
    const profile = getPublicUserProfile(login);
    const { calendars, events } = getSharedProfileData(profile);

    if (!profile) {
        return (
            <main className="public-profile-page">
                <FloatingDots count={40} />
                <section className="public-profile-not-found" role="status">
                    <h1>This profile isn’t available</h1>
                    <p>The username may have changed, or the account may no longer exist.</p>
                    <button type="button" onClick={() => navigate('/')}>Back to calendar</button>
                </section>
            </main>
        );
    }

    const isCurrentUser = profile.id === currentUser?.id;
    const initials = profile.fullName?.trim().charAt(0).toUpperCase() || '?';

    return (
        <main className="public-profile-page">
            <FloatingDots count={40} />
            <button type="button" className="public-profile-back" onClick={() => navigate('/')}>
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="m15 6-6 6 6 6" />
                </svg>
                Calendar
            </button>
            <section className="public-profile-shell" aria-labelledby="public-profile-title">
                <header className="public-profile-header">
                    <div className="public-profile-identity">
                        {profile.avatar ? (
                            <img className="public-profile-avatar" src={profile.avatar} alt="" />
                        ) : (
                            <span className="public-profile-avatar" aria-hidden="true">{initials}</span>
                        )}
                        <div>
                            <h1 id="public-profile-title">{profile.fullName || profile.login}</h1>
                            <p>@{profile.login}</p>
                        </div>
                    </div>
                    {isCurrentUser && (
                        <Link className="public-profile-edit" to="/profile">Edit profile</Link>
                    )}
                </header>

                <div className="public-profile-sections">
                    <section className="public-profile-panel" aria-labelledby="shared-calendars-title">
                        <header className="public-profile-panel-heading">
                            <h2 id="shared-calendars-title">Shared calendars</h2>
                            <span className="public-profile-count">{calendars.length}</span>
                        </header>
                        {calendars.length ? (
                            <ul className="public-profile-list">
                                {calendars.map((calendar) => (
                                    <li key={calendar.id} className="public-profile-calendar">
                                        <span className={`public-profile-calendar-dot is-${calendar.color}`}
                                            aria-hidden="true" />
                                        <div>
                                            <strong>{calendar.name}</strong>
                                            {calendar.description && <span>{calendar.description}</span>}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="public-profile-empty">You don’t share any calendars yet.</p>
                        )}
                    </section>

                    <section className="public-profile-panel" aria-labelledby="shared-events-title">
                        <header className="public-profile-panel-heading">
                            <h2 id="shared-events-title">Shared events</h2>
                            <span className="public-profile-count">{events.length}</span>
                        </header>
                        {events.length ? (
                            <ul className="public-profile-list">
                                {events.map((event) => (
                                    <li key={event.id} className="public-profile-event">
                                        <time dateTime={`${event.date}T${event.start || '00:00'}`}>
                                            {dateFormatter.format(new Date(`${event.date}T00:00:00`))}
                                        </time>
                                        <div className="public-profile-event-main">
                                            <strong>{event.title}</strong>
                                            <span>
                                                {event.start ? `${event.start}${event.end ? `–${event.end}` : ''} · ` : ''}
                                                {CATEGORY_LABELS[event.category] ?? 'Event'}
                                                {` · ${event.calendarName}`}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="public-profile-empty">You don’t have any shared events yet.</p>
                        )}
                    </section>
                </div>
            </section>
        </main>
    );
}
