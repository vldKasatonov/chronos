import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import WeekView from '../components/calendar/WeekView';
import MonthView from '../components/calendar/MonthView';
import YearView from '../components/calendar/YearView';
import EventModal from '../components/calendar/EventModal';
import EventPreview from '../components/calendar/EventPreview';
import SlotPopover from '../components/calendar/SlotPopover';
import CalendarModal from '../components/layout/CalendarModal';
import { getCurrentUser } from '../api/auth';
import { useAuth } from '../context/AuthContext.js';
import {
    createCalendar,
    deleteCalendar,
    deleteEvent,
    getCalendars,
    getEvents,
    saveEvent,
    setCalendarVisible,
    updateCalendar,
} from '../api/calendar';
import { formatPeriodTitle, getVisibleRange, shiftDate, toKey } from '../utils/date';
import { fetchVisibleEvents } from '../api/events';
import './Calendar.css';

export default function Calendar() {
    const { user: authUser } = useAuth();
    const navigate = useNavigate();
    const getInitialView = () => {
        const value = new URLSearchParams(window.location.search).get('view');
        return ['week', 'month', 'year'].includes(value) ? value : 'week';
    };

    const [view, setView] = useState(getInitialView);
    const [date, setDate] = useState(() => new Date());
    const [events, setEvents] = useState(getEvents);
    const [calendars, setCalendars] = useState(getCalendars);
    const [eventModal, setEventModal] = useState(null);
    const [calendarModal, setCalendarModal] = useState(false);
    const [editingCalendar, setEditingCalendar] = useState(null);
    const [search, setSearch] = useState('');
    const [loadingEvents, setLoadingEvents] = useState(false);
    const [eventsError, setEventsError] = useState('');
    const [previewEvent, setPreviewEvent] = useState(null);
    const [slot, setSlot] = useState(null);

    const loadEvents = async () => {
        setLoadingEvents(true);
        setEventsError('');
        const range = getVisibleRange(view, date);
        const activeCalendarIds = calendars
            .filter((calendar) => calendar.checked !== false)
            .map((calendar) => calendar.id);
        try {
            const nextEvents = await fetchVisibleEvents({
                from: range.from,
                to: range.to,
                calendarIds: activeCalendarIds,
            });
            setEvents(nextEvents);
        } catch {
            setEventsError('Events could not be loaded');
        } finally {
            setLoadingEvents(false);
        }
    };

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        params.set('view', view);
        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    }, [view]);

    useEffect(() => {
        setCalendars(getCalendars());
        loadEvents();
    }, [authUser?.region]);

    useEffect(() => {
        loadEvents();
    }, [view, date, calendars.map((calendar) => `${calendar.id}:${calendar.checked}`).join('|')]);

    useEffect(() => {
        const handleShortcut = (event) => {
            if (event.altKey && event.key.toLowerCase() === 'n') {
                event.preventDefault();
                navigate(`/events/new?date=${toKey(date)}&view=${view}`);
            }
            if (event.key.toLower?.() === 'n' && !(event.ctrlKey || event.metaKey || event.altKey) &&
                !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
                event.preventDefault();
                navigate(`/events/new?date=${toKey(date)}&view=${view}`);
            }
        };
        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, [date, navigate, view]);

    const user = getCurrentUser();
    const authorName = user?.fullName || 'Your Name';
    const activeCalendarIds = new Set(
        calendars.filter((calendar) => calendar.checked !== false).map((calendar) => calendar.id)
    );
    const calendarFilteredEvents = events.filter((event) =>
        activeCalendarIds.has(event.calendarId ?? 'main')
    );
    const visibleEvents = search.trim()
        ? calendarFilteredEvents.filter((event) =>
            event.title.toLowerCase().includes(search.trim().toLowerCase()))
        : calendarFilteredEvents;

    const handleSelectDate = (nextDate, nextView) => {
        setDate(nextDate);
        setView(nextView);
    };

    const saveEventModal = (event) => {
        const saved = saveEvent(event);
        setEvents((current) => event.id
            ? current.map((item) => item.id === event.id ? saved : item)
            : [...current, saved]);
        setEventModal(null);
        loadEvents();
    };

    const removeEvent = (event) => {
        deleteEvent(event.id);
        setEvents((current) => current.filter((item) => item.id !== event.id));
        setEventModal(null);
        setPreviewEvent(null);
        loadEvents();
    };

    const saveCalendar = (values) => {
        if (editingCalendar) {
            const updated = updateCalendar(editingCalendar.id, values);
            setCalendars((current) => current.map((calendar) =>
                calendar.id === updated.id ? { ...calendar, ...updated } : calendar
            ));
        } else {
            const created = createCalendar(values);
            setCalendars((current) => [...current, created]);
        }
        setCalendarModal(false);
        setEditingCalendar(null);
    };

    const toggleCalendar = (id, checked) => {
        setCalendarVisible(id, checked);
        setCalendars((current) => current.map((calendar) =>
            calendar.id === id ? { ...calendar, checked } : calendar
        ));
    };

    const removeCalendar = (id) => {
        deleteCalendar(id);
        setCalendars((current) => current.filter((calendar) => calendar.id !== id));
    };

    const openCalendarModal = (calendar = null) => {
        setEditingCalendar(calendar);
        setCalendarModal(true);
    };

    const openSlot = (selectedDate, position) => {
        setSlot({
            date: toKey(selectedDate),
            start: selectedDate.getHours ? `${String(selectedDate.getHours()).padStart(2, '0')}:${String(selectedDate.getMinutes()).padStart(2, '0')}` : '',
            position,
        });
    };

    const saveSlotEvent = (values) => {
        const saved = saveEvent(values);
        setEvents((current) => [...current, saved]);
        setSlot(null);
        loadEvents();
    };

    const quickChangeEventColor = (color) => {
        if (!previewEvent) return;
        const updated = saveEvent({ ...previewEvent, color });
        setEvents((current) => current.map((event) => event.id === updated.id ? updated : event));
        setPreviewEvent(updated);
        loadEvents();
    };

    const changeTaskCompletion = (completed) => {
        if (!previewEvent || previewEvent.category !== 'task' || previewEvent.readonly) return;
        const updated = saveEvent({ ...previewEvent, completed });
        setEvents((current) => current.map((event) => event.id === updated.id ? updated : event));
        setPreviewEvent(updated);
    };

    const headerProps = {
        title: formatPeriodTitle(view, date),
        view,
        onViewChange: setView,
        onPrev: () => setDate((current) => shiftDate(view, current, -1)),
        onNext: () => setDate((current) => shiftDate(view, current, 1)),
        onToday: () => setDate(new Date()),
        onCreateEvent: () => navigate(`/events/new?date=${toKey(date)}&view=${view}`),
        search,
        onSearchChange: setSearch,
    };

    return (
        <AppLayout
            headerProps={headerProps}
            sidebarProps={{
                calendars,
                onCreateCalendar: () => openCalendarModal(),
                onToggleCalendar: toggleCalendar,
                onDeleteCalendar: removeCalendar,
                onEditCalendar: (calendar) => openCalendarModal(calendar),
            }}
        >
            <div className="calendar-authors">
                <span>Authors:</span>
                <span className="calendar-author" role="img" aria-label={authorName}>
                    {authorName.trim().charAt(0).toUpperCase()}
                </span>
            </div>

            {eventsError && (
                <div className="calendar-load-error" role="alert">
                    <span>{eventsError}</span>
                    <button type="button" onClick={loadEvents}>Try again</button>
                </div>
            )}

            <div className="calendar-view-area" aria-busy={loadingEvents}>
                {loadingEvents && (
                    <div className="calendar-loading" role="status">
                        <span className="calendar-loading-label">Loading events...</span>
                    </div>
                )}
                {view === 'week' && (
                    <WeekView date={date} events={visibleEvents}
                        onSelectDate={(selectedDate, position) => openSlot(selectedDate, position)}
                        onEditEvent={(event) => setPreviewEvent(event.readonly ? event : event)} />
                )}
                {view === 'month' && (
                    <MonthView date={date} events={visibleEvents}
                        onSelectDate={(selectedDate, position) => openSlot(selectedDate, position)}
                        onEditEvent={(event) => setPreviewEvent(event)} />
                )}
                {view === 'year' && (
                    <YearView date={date} events={visibleEvents} onSelectDate={handleSelectDate} />
                )}
            </div>

            {eventModal && (
                <EventModal
                    date={eventModal.date}
                    event={eventModal.event}
                    calendars={calendars}
                    onSave={saveEventModal}
                    onDelete={removeEvent}
                    onClose={() => setEventModal(null)}
                />
            )}
            {previewEvent && (
                <EventPreview
                    event={previewEvent}
                    calendars={calendars}
                    onEdit={(event) => {
                        setPreviewEvent(null);
                        setEventModal({ date: event.date, event });
                    }}
                    onDelete={(event) => {
                        removeEvent(event);
                        setPreviewEvent(null);
                    }}
                    onColorChange={quickChangeEventColor}
                    onToggleCompleted={changeTaskCompletion}
                    onClose={() => setPreviewEvent(null)}
                />
            )}
            {slot && (
                <SlotPopover
                    date={slot.date}
                    start={slot.start}
                    position={slot.position}
                    calendars={calendars}
                    onSave={saveSlotEvent}
                    onClose={() => setSlot(null)}
                />
            )}
            {calendarModal && (
                <CalendarModal
                    calendar={editingCalendar}
                    onSave={saveCalendar}
                    onClose={() => {
                        setCalendarModal(false);
                        setEditingCalendar(null);
                    }}
                />
            )}
        </AppLayout>
    );
}
