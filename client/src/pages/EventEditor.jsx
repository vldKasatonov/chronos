import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import EventForm from '../components/calendar/EventForm';
import { getEvents, saveEvent } from '../api/calendar';
import { fetchCalendars, resolveCalendarId } from '../api/calendars';
import './EventEditor.css';

export default function EventEditor() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const [calendars, setCalendars] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const date = searchParams.get('date') ?? new Date().toISOString().slice(0, 10);
    const view = searchParams.get('view') ?? 'week';
    const start = searchParams.get('start') ?? '';

    useEffect(() => {
        let active = true;
        fetchCalendars()
            .then((items) => {
                if (active) setCalendars(items);
            })
            .catch(() => {
                if (active) setLoadError('Calendars could not be loaded');
            });
        return () => {
            active = false;
        };
    }, [attempt]);

    const event = useMemo(() => {
        if (!id || !calendars) return null;
        const found = getEvents().find((item) => String(item.id) === id);
        return found ? { ...found, calendarId: resolveCalendarId(found.calendarId, calendars) } : null;
    }, [id, calendars]);

    const save = (values) => {
        saveEvent({ ...event, ...values });
        navigate(`/?view=${view}`, { replace: true });
    };

    const cancel = () => navigate(`/?view=${view}`, { replace: true });

    const retry = () => {
        setLoadError('');
        setAttempt((value) => value + 1);
    };

    return (
        <main className="event-editor-page">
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
