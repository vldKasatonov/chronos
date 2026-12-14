import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    acceptCalendarInvitation,
    declineCalendarInvitation,
    getCalendarInvitations,
    getCalendars,
    getEventInvitations,
    getEvents,
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    respondToEventInvitation,
} from '../api/calendar';
import { getPublicUserProfile } from '../api/auth';
import './Notifications.css';
import FloatingDots from '../components/FloatingDots';

const dateFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
});

export default function Notifications() {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState(getNotifications);
    const calendars = getCalendars();
    const events = getEvents();

    const refresh = () => setNotifications(getNotifications());

    const openNotification = (notification) => {
        markNotificationRead(notification.id);
        refresh();
    };

    const respond = (notification, response) => {
        if (notification.type === 'calendar') {
            if (response === 'accepted') acceptCalendarInvitation(notification.invitationId);
            else declineCalendarInvitation(notification.invitationId);
            markNotificationRead(notification.id);
            refresh();
            if (response === 'accepted') navigate('/', { replace: true });
            return;
        }
        respondToEventInvitation(notification.invitationId, response);
        markNotificationRead(notification.id);
        refresh();
    };

    const getInvitation = (notification) => {
        const invitations = notification.type === 'calendar'
            ? getCalendarInvitations()
            : getEventInvitations();
        return invitations.find((item) => item.id === notification.invitationId);
    };

    const getCalendarName = (invitation) => calendars.find((calendar) =>
        calendar.id === invitation?.calendarId
    )?.name;

    return (
        <main className="notifications-page">
            <FloatingDots count={15} />
            <section className="notifications-shell">
                <header className="notifications-header">
                    <div>
                        <button type="button" className="notifications-back" onClick={() => navigate('/')}
                            aria-label="Back to calendar">
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="m15 6-6 6 6 6" />
                            </svg>
                        </button>
                        <div>
                            <h1>Notifications</h1>
                        </div>
                    </div>
                    {notifications.some((notification) => notification.status === 'unread') && (
                        <button type="button" className="notifications-read-all"
                            onClick={() => {
                                markAllNotificationsRead();
                                refresh();
                            }}>
                            Mark all as read
                        </button>
                    )}
                </header>

                {notifications.length === 0 ? (
                    <div className="notifications-empty">
                        <h2>You’re all caught up</h2>
                        <p>New calendar and event invitations will appear here.</p>
                        <button type="button" onClick={() => navigate('/')}>Back to calendar</button>
                    </div>
                ) : (
                    <div className="notifications-list">
                        {notifications.map((notification) => {
                            const invitation = getInvitation(notification);
                            const senderProfile = notification.senderEmail
                                ? getPublicUserProfile(notification.senderEmail)
                                : null;
                            const calendarName = notification.type === 'calendar'
                                ? (invitation?.calendarName ?? getCalendarName(invitation) ?? 'Calendar')
                                : (calendars.find((calendar) => calendar.id === invitation?.calendarId)?.name ?? 'Calendar');
                            const event = notification.type === 'event'
                                ? events.find((item) => item.id === invitation?.eventId)
                                : null;
                            const responseStatus = notification.responseStatus ?? invitation?.status;
                            const pending = invitation?.status === 'pending' && !notification.responseStatus;

                            return (
                                <article
                                    key={notification.id}
                                    className={`notification-card ${notification.status === 'unread' ? 'is-unread' : ''}`}
                                    onMouseEnter={() => openNotification(notification)}
                                >
                                    <span className="notification-avatar" aria-hidden="true">
                                        {(notification.senderName || 'U').trim().charAt(0).toUpperCase()}
                                    </span>
                                    <div className="notification-content">
                                        <div className="notification-title-row">
                                            <h2>{notification.title}</h2>
                                            <time dateTime={notification.createdAt}>
                                                {dateFormatter.format(new Date(notification.createdAt))}
                                            </time>
                                        </div>
                                        <p className="notification-sender">
                                            {senderProfile ? (
                                                <button type="button" className="notification-profile-link"
                                                    onClick={() => navigate(`/people/${encodeURIComponent(senderProfile.login)}`)}>
                                                    {notification.senderName}
                                                </button>
                                            ) : <strong>{notification.senderName}</strong>}
                                            {notification.senderEmail && <span>{notification.senderEmail}</span>}
                                        </p>
                                        <p className="notification-message">{notification.message}</p>

                                        <dl className="notification-details">
                                            <div>
                                                <dt>{notification.type === 'calendar' ? 'Calendar' : 'Event'}</dt>
                                                <dd>{notification.type === 'calendar'
                                                    ? calendarName
                                                    : event?.title ?? invitation?.eventTitle ?? 'Event'}</dd>
                                            </div>
                                            {notification.type === 'calendar' && (
                                                <div>
                                                    <dt>Role</dt>
                                                    <dd>{invitation?.role === 'editor' ? 'Editor' : 'Viewer'}</dd>
                                                </div>
                                            )}
                                            {notification.type === 'event' && invitation?.eventDate && (
                                                <div>
                                                    <dt>Date</dt>
                                                    <dd>{new Intl.DateTimeFormat(undefined, { dateStyle: 'long' })
                                                        .format(new Date(`${invitation.eventDate}T00:00:00`))}</dd>
                                                </div>
                                            )}
                                        </dl>

                                        {pending ? (
                                            <footer className="notification-actions">
                                                <button type="button" className="notification-decline"
                                                    onClick={() => respond(notification, 'declined')}>
                                                    Decline
                                                </button>
                                                <button type="button" className="notification-accept"
                                                    onClick={() => respond(notification, 'accepted')}>
                                                    Accept
                                                </button>
                                            </footer>
                                        ) : (
                                            <span className={`notification-response is-${responseStatus ?? 'unavailable'}`}>
                                                {responseStatus === 'accepted'
                                                    ? 'Accepted'
                                                    : responseStatus === 'declined'
                                                        ? 'Declined'
                                                        : 'Invitation unavailable'}
                                            </span>
                                        )}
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
