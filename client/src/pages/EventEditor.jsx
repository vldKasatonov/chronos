import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import EventForm from '../components/calendar/EventForm';
import { getCalendars, getEvents, saveEvent } from '../api/calendar';
import './EventEditor.css';

export default function EventEditor() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const [calendars] = useState(getCalendars);
    const [today] = useState(() => new Date().toISOString().slice(0, 10));
    const event = useMemo(
        () => id ? getEvents().find((item) => item.id === id) ?? null : null,
        [id]
    );
    const date = searchParams.get('date') ?? today;
    const view = searchParams.get('view') ?? 'week';
    const start = searchParams.get('start') ?? '';

    const save = (values) => {
        saveEvent({ ...event, ...values });
        navigate(`/?view=${view}`, { replace: true });
    };

    const cancel = () => navigate(`/?view=${view}`, { replace: true });

    return (
        <main className="event-editor-page">
            <section className="event-editor-card">
                <header className="event-editor-header">
                    <div>
                        <h1>{event ? 'Edit event' : 'Create event'}</h1>
                    </div>
                    <button type="button" onClick={cancel} aria-label="Close">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <path d="M7 7l10 10M17 7 7 17" />
                        </svg>
                    </button>
                </header>
                <EventForm
                    event={event}
                    defaults={{ date, start }}
                    calendars={calendars}
                    onSubmit={save}
                    onCancel={cancel}
                    submitLabel={event ? 'Save changes' : 'Create event'}
                />
            </section>
        </main>
    );
}
