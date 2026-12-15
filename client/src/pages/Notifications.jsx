import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchInvitations, respondToInvitation } from '../api/invitations';
import EventLocation from '../components/calendar/EventLocation';
import './Notifications.css';
import FloatingDots from '../components/FloatingDots';

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });
const RESPONSE_NAMES = { accepted: 'Accepted', declined: 'Declined' };

const formatWhen = (event) => {
    const day = dateFormatter.format(new Date(`${event.date}T00:00:00`));
    if (event.isAllDay || !event.start) return day;
    return `${day}, ${event.start}–${event.end}`;
};

// Unanswered invitations first, each group by date.
const sortInvitations = (items) => [...items].sort((first, second) =>
    Number(second.myStatus === 'pending') - Number(first.myStatus === 'pending') ||
    first.date.localeCompare(second.date) ||
    (first.start ?? '').localeCompare(second.start ?? ''));

export default function Notifications() {
    const navigate = useNavigate();
    const [invitations, setInvitations] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [answering, setAnswering] = useState(null);

    useEffect(() => {
        let active = true;
        fetchInvitations()
            .then((items) => {
                if (active) setInvitations(sortInvitations(items));
            })
            .catch(() => {
                if (active) setLoadError('Invitations could not be loaded');
            });
        return () => {
            active = false;
        };
    }, [attempt]);

    const retry = () => {
        setLoadError('');
        setInvitations(null);
        setAttempt((value) => value + 1);
    };

    const respond = async (event, status) => {
        setAnswering(event.id);
        try {
            const saved = await respondToInvitation(event.id, status);
            setInvitations((current) => current.map((item) =>
                item.id === event.id ? { ...item, myStatus: saved.myStatus ?? status } : item));
        } catch {
            // The request error is shown as a toast.
        } finally {
            setAnswering(null);
        }
    };

    const pendingCount = invitations?.filter((event) => event.myStatus === 'pending').length ?? 0;

    return (
        <main className="notifications-page">
            <FloatingDots count={15} />
            <section className="notifications-shell">
                <header className="notifications-header">
                    <div>
                        <button type="button" className="notifications-back" onClick={() => navigate('/')}
                            aria-label="Back to home">
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="m15 6-6 6 6 6" />
                            </svg>
                        </button>
                        <div>
                            <h1>Notifications</h1>
                            {pendingCount > 0 && <p>{pendingCount} waiting for your answer</p>}
                        </div>
                    </div>
                </header>

                {loadError && (
                    <div className="notifications-empty" role="alert">
                        <h2>{loadError}</h2>
                        <button type="button" onClick={retry}>Try again</button>
                    </div>
                )}
                {!loadError && !invitations && <p role="status">Loading invitations…</p>}
                {invitations?.length === 0 && (
                    <div className="notifications-empty">
                        <h2>You’re all caught up</h2>
                        <p>Invitations to upcoming events will appear here.</p>
                        <button type="button" onClick={() => navigate('/')}>Back to home</button>
                    </div>
                )}
                {invitations?.length > 0 && (
                    <div className="notifications-list">
                        {invitations.map((event) => {
                            const pending = event.myStatus === 'pending';
                            const sender = event.ownerName ?? 'Someone';
                            return (
                                <article key={event.id}
                                    className={`notification-card ${pending ? 'is-unread' : ''}`}>
                                    <span className="notification-avatar" aria-hidden="true">
                                        {sender.trim().charAt(0).toUpperCase()}
                                    </span>
                                    <div className="notification-content">
                                        <div className="notification-title-row">
                                            <h2>{event.title}</h2>
                                        </div>
                                        <p className="notification-sender">
                                            <strong>{sender}</strong>
                                        </p>
                                        <p className="notification-message">invited you to an event</p>

                                        <dl className="notification-details">
                                            <div>
                                                <dt>When</dt>
                                                <dd>{formatWhen(event)}</dd>
                                            </div>
                                            {event.location && (
                                                <div>
                                                    <dt>Where</dt>
                                                    <dd><EventLocation location={event.location} /></dd>
                                                </div>
                                            )}
                                        </dl>

                                        <footer className="notification-actions">
                                            {!pending && (
                                                <span className={`notification-response is-${event.myStatus}`}>
                                                    {RESPONSE_NAMES[event.myStatus] ?? event.myStatus}
                                                </span>
                                            )}
                                            <button type="button" onClick={() => navigate(`/?event=${event.id}`)}>
                                                Open
                                            </button>
                                            {event.myStatus !== 'declined' && (
                                                <button type="button" className="notification-decline"
                                                    disabled={answering === event.id}
                                                    onClick={() => respond(event, 'declined')}>
                                                    Decline
                                                </button>
                                            )}
                                            {event.myStatus !== 'accepted' && (
                                                <button type="button" className="notification-accept"
                                                    disabled={answering === event.id}
                                                    onClick={() => respond(event, 'accepted')}>
                                                    Accept
                                                </button>
                                            )}
                                        </footer>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </main>
    );
}
