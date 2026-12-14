import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    acceptCalendarInvitation,
    declineCalendarInvitation,
    getCalendarInvitations,
    getEventInvitations,
    respondToEventInvitation,
} from '../api/calendar';
import './Invitation.css';

export default function Invitation() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const type = searchParams.get('type') ?? 'calendar';
    const id = searchParams.get('id') ?? '';
    const [done, setDone] = useState(false);
    const invitation = type === 'calendar'
        ? getCalendarInvitations('').find((item) => item.id === id)
        : getEventInvitations('').find((item) => item.id === id);
    const status = invitation?.status ?? '';
    const title = done
        ? 'Response saved'
        : invitation
            ? 'Would you like to join?'
            : 'Invitation unavailable';
    const message = done
        ? 'Your response has been recorded.'
        : !invitation
            ? 'This invitation may have expired or been removed.'
            : status === 'pending'
                ? 'Choose whether to accept or decline this invitation.'
                : 'You can still update your response.';

    const respond = (response) => {
        if (type === 'calendar') {
            if (response === 'accepted') acceptCalendarInvitation(id);
            else declineCalendarInvitation(id);
            setDone(true);
            if (response === 'accepted') navigate('/', { replace: true });
            return;
        }
        respondToEventInvitation(id, response);
        setDone(true);
    };

    return (
        <main className="invitation-page">
            <section className="invitation-card">
                <span className="invitation-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                        <path d="M3.5 6.5h17v11h-17zM4 7l8 6 8-6" />
                    </svg>
                </span>
                <p className="invitation-eyebrow">{type === 'calendar' ? 'Calendar invitation' : 'Event invitation'}</p>
                <h1>{title}</h1>
                <p>{message}</p>
                {!done && invitation && (
                    <footer>
                        <button type="button" className="invitation-decline"
                            onClick={() => respond('declined')}>
                            Decline
                        </button>
                        <button type="button" className="invitation-accept"
                            onClick={() => respond('accepted')}>
                            Accept
                        </button>
                    </footer>
                )}
                {done && (
                    <button type="button" className="invitation-accept"
                        onClick={() => navigate('/', { replace: true })}>
                        Back to calendar
                    </button>
                )}
            </section>
        </main>
    );
}
