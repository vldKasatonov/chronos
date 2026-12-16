import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchInvitations, respondToInvitation } from '../api/invitations';
import { fetchNotifications, markNotificationsRead } from '../api/notifications';
import Avatar from '../components/Avatar';
import EventLocation from '../components/calendar/EventLocation';
import { LOCALE } from '../utils/date';
import { formatLongPeriod } from '../utils/eventPeriod';
import './Notifications.css';
import FloatingDots from '../components/FloatingDots';

const RESPONSE_NAMES = { accepted: 'Accepted', declined: 'Declined' };
const ROLE_NAMES = { editor: 'Editor', viewer: 'Viewer' };
const CATEGORY_PHRASES = { arrangement: 'an arrangement', reminder: 'a reminder', task: 'a task' };

const addedFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeStyle: 'short' });

const sortBySentDate = (invitations, notices) => [
    ...invitations.map((event) => ({ event, sentAt: Number(event.invitedAt) })),
    ...notices.map((notice) => ({ notice, sentAt: Number(notice.createdAt) })),
].sort((first, second) => second.sentAt - first.sentAt);

function getNoticeContent({ event, previousEvent, calendarName, role, createdAt }) {
    if (!event) {
        return {
            title: calendarName,
            message: 'added you to a calendar',
            details: [
                ['Your role', ROLE_NAMES[role] ?? role],
                ['Added', addedFormatter.format(createdAt)],
            ],
        };
    }

    const phrase = CATEGORY_PHRASES[event.category] ?? 'an event';
    const calendar = calendarName ? [['Calendar', calendarName]] : [];
    if (previousEvent) {
        return {
            title: event.title,
            message: `rescheduled ${phrase}`,
            details: [...calendar, ['Before', formatLongPeriod(previousEvent)], ['Now', formatLongPeriod(event)]],
        };
    }
    return {
        title: event.title,
        message: `added ${phrase} to a shared calendar`,
        details: [...calendar, [event.category === 'task' ? 'Due date' : 'When', formatLongPeriod(event)]],
    };
}

function NoticeCard({ notice }) {
    const sender = notice.senderName || 'Someone';
    const { title, message, details } = getNoticeContent(notice);
    return (
        <article className={`notification-card ${notice.isRead ? '' : 'is-unread'}`}>
            <Avatar className="notification-avatar" avatar={notice.senderAvatar} name={sender} />
            <div className="notification-content">
                <div className="notification-title-row">
                    <h2>{title}</h2>
                </div>
                <p className="notification-sender">
                    <strong>{sender}</strong>
                </p>
                <p className="notification-message">{message}</p>

                <dl className="notification-details">
                    {details.map(([name, value]) => (
                        <div key={name}>
                            <dt>{name}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </article>
    );
}

export default function Notifications() {
    const navigate = useNavigate();
    const [invitations, setInvitations] = useState(null);
    const [notices, setNotices] = useState([]);
    const [loadError, setLoadError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [answering, setAnswering] = useState(null);

    useEffect(() => {
        let active = true;
        Promise.all([fetchInvitations(), fetchNotifications()])
            .then(([items, loadedNotices]) => {
                if (!active) return;
                setInvitations(items);
                setNotices(loadedNotices);
                const unreadIds = loadedNotices.filter((notice) => !notice.isRead).map((notice) => notice.id);
                if (unreadIds.length) markNotificationsRead(unreadIds).catch(() => {});
            })
            .catch(() => {
                if (active) setLoadError('Notifications could not be loaded');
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
        } finally {
            setAnswering(null);
        }
    };

    const pendingCount = invitations?.filter((event) => event.myStatus === 'pending').length ?? 0;
    const isEmpty = invitations?.length === 0 && notices.length === 0;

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
                {!loadError && !invitations && <p role="status">Loading notifications…</p>}
                {isEmpty && (
                    <div className="notifications-empty">
                        <h2>You’re all caught up</h2>
                        <p>Event invitations and news from shared calendars will appear here.</p>
                        <button type="button" onClick={() => navigate('/')}>Back to home</button>
                    </div>
                )}
                {invitations && !isEmpty && (
                    <div className="notifications-list">
                        {sortBySentDate(invitations, notices).map(({ event, notice }) => {
                            if (notice) return <NoticeCard key={notice.id} notice={notice} />;
                            const pending = event.myStatus === 'pending';
                            const sender = event.ownerName ?? 'Someone';
                            return (
                                <article key={event.id}
                                    className={`notification-card ${pending ? 'is-unread' : ''}`}>
                                    <Avatar className="notification-avatar" avatar={event.ownerAvatar} name={sender} />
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
                                                <dd>{formatLongPeriod(event)}</dd>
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
