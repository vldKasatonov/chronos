import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import FloatingDots from '../components/FloatingDots';
import EventForm from '../components/calendar/EventForm';
import { fetchCalendars } from '../api/calendars';
import { createEvent, fetchEvent, updateEvent } from '../api/events';
import { toLocalDateKey } from '../api/mappers';
import { useToday } from '../hooks/useToday';
import './EventEditor.css';

export default function EventEditor() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    // null while loading; the event stays null for a new one.
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const today = useToday();
    const date = searchParams.get('date') ?? toLocalDateKey(today);
    const view = searchParams.get('view') ?? 'week';
    const start = searchParams.get('start') ?? '';

    useEffect(() => {
        let active = true;
        Promise.all([fetchCalendars(), id ? fetchEvent(id) : null])
            .then(([calendars, event]) => {
                if (!active) return;
                if (event?.readonly) setLoadError('You cannot edit this event');
                else setData({ calendars, event });
            })
            .catch((error) => {
                if (!active) return;
                const status = error?.response?.status;
                setLoadError(status === 404 || status === 403
                    ? 'This event was not found'
                    : `${id ? 'The event' : 'Calendars'} could not be loaded`);
            });
        return () => {
            active = false;
        };
    }, [id, attempt]);

    const calendars = data?.calendars ?? null;
    const event = data?.event ?? null;

    // A rejected promise keeps the form open: the request error is shown as a toast.
    const save = async (values) => {
        if (event) await updateEvent(event, values);
        else await createEvent(values);
        navigate(`/?view=${view}`, { replace: true });
    };

    const cancel = () => navigate(`/?view=${view}`, { replace: true });

    useEffect(() => {
        const handleKey = (event) => {
            if (event.key !== 'Escape' || event.isComposing) return;
            // Here Escape may be closing the list or the date picker of the field: the next one leaves the page.
            if (event.target?.matches?.('select, input[type="date"], input[type="time"]')) {
                event.target.blur();
                return;
            }
            navigate(`/?view=${view}`, { replace: true });
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [navigate, view]);

    const retry = () => {
        setLoadError('');
        setAttempt((value) => value + 1);
    };

    return (
        <main className="event-editor-page">
            <FloatingDots />
            <section className="event-editor-card">
                <header className="event-editor-header">
                    <div>
                        <h1>{id ? 'Edit event' : 'Create event'}</h1>
                    </div>
                    <button type="button" onClick={cancel} aria-label="Close">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M7 7l10 10M17 7 7 17" />
                        </svg>
                    </button>
                </header>
                {loadError && (
                    <div className="calendar-load-error" role="alert">
                        <span>{loadError}</span>
                        <button type="button" onClick={retry}>Try again</button>
                    </div>
                )}
                {!loadError && !calendars && <p role="status">Loading calendars…</p>}
                {calendars && (
                    <EventForm
                        event={event}
                        defaults={{ date, start }}
                        calendars={calendars}
                        onSubmit={save}
                        onCancel={cancel}
                        submitLabel={event ? 'Save changes' : 'Create event'}
                    />
                )}
            </section>
        </main>
    );
}
