import { useEffect, useState } from 'react';
import AppLayout from '../components/layout/AppLayout';
import WeekView from '../components/calendar/WeekView';
import MonthView from '../components/calendar/MonthView';
import YearView from '../components/calendar/YearView';
import EventModal from '../components/calendar/EventModal';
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
import { formatPeriodTitle, shiftDate, toKey } from '../utils/date';
import './Calendar.css';

export default function Calendar() {
    const { user: authUser } = useAuth();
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

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        params.set('view', view);
        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    }, [view]);

    useEffect(() => {
        setCalendars(getCalendars());
        setEvents(getEvents());
    }, [authUser?.region]);

    useEffect(() => {
        const handleShortcut = (event) => {
            if (event.altKey && event.key.toLowerCase() === 'n') {
                event.preventDefault();
                setEventModal({ date: toKey(date), event: null });
            }
        };
        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, [date]);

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

    const openEvent = (selectedDate = date, event = null) => {
        setEventModal({ date: toKey(selectedDate), event });
    };

    const saveEventModal = (event) => {
        const saved = saveEvent(event);
        setEvents((current) => event.id
            ? current.map((item) => item.id === event.id ? saved : item)
            : [...current, saved]);
        setEventModal(null);
    };

    const removeEvent = (event) => {
        deleteEvent(event.id);
        setEvents((current) => current.filter((item) => item.id !== event.id));
        setEventModal(null);
    };

    const saveCalendar = (values) => {
        if (editingCalendar) {
            const updated = updateCalendar(editingCalendar.id, values);
            setCalendars((current) => current.map((calendar) =>
                calendar.id === updated.id ? { ...calendar, ...updated } : calendar
            ));
        } else {
            setCalendars((current) => [...current, createCalendar(values)]);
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

    const openEventModal = (selectedDate = date, event = null) => {
        if (event?.readonly || event?.calendarId === 'holidays') return;
        openEvent(selectedDate, event);
    };

    const headerProps = {
        title: formatPeriodTitle(view, date),
        view,
        onViewChange: setView,
        onPrev: () => setDate((current) => shiftDate(view, current, -1)),
        onNext: () => setDate((current) => shiftDate(view, current, 1)),
        onToday: () => setDate(new Date()),
        onCreateEvent: () => openEvent(),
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

            {view === 'week' && (
                <WeekView date={date} events={visibleEvents}
                    onSelectDate={(selectedDate) => openEvent(selectedDate)}
                    onEditEvent={(event) => openEventModal(new Date(`${event.date}T00:00:00`), event)} />
            )}
            {view === 'month' && (
                <MonthView date={date} events={visibleEvents}
                    onSelectDate={openEvent} onEditEvent={(event) =>
                        openEventModal(new Date(`${event.date}T00:00:00`), event)} />
            )}
            {view === 'year' && (
                <YearView date={date} events={visibleEvents} onSelectDate={handleSelectDate} />
            )}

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
