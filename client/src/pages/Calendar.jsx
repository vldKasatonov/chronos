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
    deleteEvent,
    getCategoryVisibility,
    getEvents,
    saveEvent,
    setCategoryVisible,
} from '../api/calendar';
import {
    applyParticipantChanges,
    createCalendar,
    deleteCalendar,
    fetchCalendar,
    fetchCalendars,
    getCalendarParticipants,
    getMainCalendar,
    leaveCalendar as leaveCalendarRequest,
    planParticipantChanges,
    resolveCalendarId,
    setCalendarVisibility,
    updateCalendar,
} from '../api/calendars';
import { formatPeriodTitle, getVisibleRange, shiftDate, toKey } from '../utils/date';
import { filterVisibleEvents, searchEvents } from '../utils/eventFilters';
import { fetchVisibleEvents } from '../api/events';
import { EVENT_CATEGORY_OPTIONS } from '../data/eventCategories';
import './Calendar.css';

const SEARCH_PAGE_SIZE = 5;
const SYNC_INTERVAL_MS = 5000;

// Events are still stored locally (until they move to the API): old ones may point to "main".
const withCalendarIds = (events, calendars) => events.map((event) => {
    const calendarId = resolveCalendarId(event.calendarId, calendars);
    return calendarId === event.calendarId ? event : { ...event, calendarId };
});

export default function Calendar() {
    const { user: authUser } = useAuth();
    const navigate = useNavigate();
    const getInitialView = () => {
        const value = new URLSearchParams(window.location.search).get('view');
        return ['week', 'month', 'year'].includes(value) ? value : 'week';
    };

    const [view, setView] = useState(getInitialView);
    const [date, setDate] = useState(() => new Date());
    const [events, setEvents] = useState([]);
    const [calendars, setCalendars] = useState([]);
    const [calendarsLoading, setCalendarsLoading] = useState(true);
    const [calendarsError, setCalendarsError] = useState('');
    const [eventModal, setEventModal] = useState(null);
    const [calendarModal, setCalendarModal] = useState(false);
    const [editingCalendar, setEditingCalendar] = useState(null);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [searchPage, setSearchPage] = useState(1);
    const [categoryVisibility, setCategoryVisibility] = useState(getCategoryVisibility);
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [eventsError, setEventsError] = useState('');
    const [previewEvent, setPreviewEvent] = useState(null);
    const [slot, setSlot] = useState(null);
    const [syncNotice, setSyncNotice] = useState('');
    const currentUser = getCurrentUser();

    const canManageEvent = (event) => {
        if (!event || event.readonly || event.calendarId === 'holidays') return false;
        const calendar = calendars.find((item) => item.id === resolveCalendarId(event.calendarId, calendars));
        const role = calendar?.role;
        return role === 'owner' || (role === 'editor' && event.owner === currentUser?.id);
    };

    const loadCalendars = async ({ silent = false } = {}) => {
        if (!silent) setCalendarsError('');
        try {
            const nextCalendars = await fetchCalendars({ silent });
            setCalendars(nextCalendars);
            setCalendarsError('');
            return nextCalendars;
        } catch {
            if (!silent) setCalendarsError('Calendars could not be loaded');
            return null;
        } finally {
            setCalendarsLoading(false);
        }
    };

    const loadEvents = async () => {
        setLoadingEvents(true);
        setEventsError('');
        const range = getVisibleRange(view, date);
        const activeCalendarIds = calendars
            .filter((calendar) => calendar.checked !== false)
            .map((calendar) => calendar.id);
        const mainCalendar = getMainCalendar(calendars);
        if (mainCalendar && activeCalendarIds.includes(mainCalendar.id)) activeCalendarIds.push('main');
        try {
            const nextEvents = await fetchVisibleEvents({
                from: range.from,
                to: range.to,
                calendarIds: activeCalendarIds,
            });
            setEvents(withCalendarIds(nextEvents, calendars));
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
        const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
        return () => window.clearTimeout(timeout);
    }, [search]);

    // On the first render and after a region change (the holidays calendar depends on it).
    useEffect(() => {
        loadCalendars();
    }, [authUser?.region]);

    useEffect(() => {
        loadEvents();
    }, [view, date, calendars.map((calendar) => `${calendar.id}:${calendar.checked}`).join('|')]);

    // Picks up changes of other members: removed or unshared calendars disappear here too.
    useEffect(() => {
        let active = true;
        const sync = async () => {
            const nextCalendars = await loadCalendars({ silent: true });
            if (!active || !nextCalendars) return;
            const nextIds = new Set(nextCalendars.map((calendar) => calendar.id));
            const removedCalendar = calendars.find((calendar) => !calendar.fixed && !nextIds.has(calendar.id));
            if (removedCalendar) setSyncNotice(`The calendar "${removedCalendar.name}" is no longer available`);

            const localEvents = withCalendarIds(getEvents(), nextCalendars);
            setEvents((current) => current.filter((event) => !event.calendarId || nextIds.has(event.calendarId)));
            setPreviewEvent((current) => {
                if (!current) return null;
                const stillExists = localEvents.some((event) => event.id === current.id) &&
                    nextIds.has(resolveCalendarId(current.calendarId, nextCalendars));
                if (!stillExists) {
                    setSyncNotice('This event was removed');
                    return null;
                }
                return current;
            });
        };
        const interval = window.setInterval(sync, SYNC_INTERVAL_MS);
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') sync();
        };
        const handleStorage = () => sync();
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('storage', handleStorage);
        return () => {
            active = false;
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('storage', handleStorage);
        };
    }, [calendars]);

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
    const activeCalendarKey = [...activeCalendarIds].sort().join('|');
    const activeCategoryKey = EVENT_CATEGORY_OPTIONS
        .filter(({ value }) => categoryVisibility[value] !== false)
        .map(({ value }) => value)
        .join('|');
    const visibleEvents = filterVisibleEvents(events, {
        calendarIds: activeCalendarIds,
        categoryVisibility,
    });
    const searchLoading = Boolean(search.trim()) && search.trim() !== debouncedSearch;
    const searchMatches = debouncedSearch && !searchLoading
        ? searchEvents(withCalendarIds(getEvents(), calendars), debouncedSearch, {
            calendarIds: new Set(activeCalendarKey ? activeCalendarKey.split('|') : []),
            categoryVisibility: Object.fromEntries(
                EVENT_CATEGORY_OPTIONS.map(({ value }) => [
                    value,
                    activeCategoryKey.split('|').includes(value),
                ])
            ),
        })
        : [];
    const searchPageCount = Math.max(1, Math.ceil(searchMatches.length / SEARCH_PAGE_SIZE));
    const currentSearchPage = Math.min(searchPage, searchPageCount);
    const searchResults = searchMatches.slice(
        (currentSearchPage - 1) * SEARCH_PAGE_SIZE,
        currentSearchPage * SEARCH_PAGE_SIZE
    );
    const hasVisibleCategory = activeCategoryKey.length > 0;
    const busy = loadingEvents || calendarsLoading;

    const handleSelectDate = (nextDate, nextView) => {
        setDate(nextDate);
        setView(nextView);
    };

    const saveEventModal = (event) => {
        if (event.id && !canManageEvent(event)) return;
        const saved = saveEvent(event);
        setEvents((current) => event.id
            ? current.map((item) => item.id === event.id ? saved : item)
            : [...current, saved]);
        setEventModal(null);
        loadEvents();
    };

    const removeEvent = (event) => {
        if (!canManageEvent(event)) return;
        deleteEvent(event.id);
        setEvents((current) => current.filter((item) => item.id !== event.id));
        setEventModal(null);
        setPreviewEvent(null);
        loadEvents();
    };

    // Throws when the calendar itself can't be saved, so the form stays open.
    const saveCalendar = async (values) => {
        const fields = { name: values.name, description: values.description, color: values.color };
        const saved = editingCalendar
            ? await updateCalendar(editingCalendar.id, fields)
            : await createCalendar(fields);
        const changes = planParticipantChanges(
            editingCalendar ? getCalendarParticipants(editingCalendar) : [],
            values.coauthors ?? []
        );
        const failed = await applyParticipantChanges(saved.id, changes);
        if (failed.length) {
            setSyncNotice(`Access was not updated for: ${failed.map((change) => change.email).join(', ')}`);
        }
        setCalendarModal(false);
        setEditingCalendar(null);
        await loadCalendars();
    };

    const toggleCalendar = async (id, checked) => {
        const update = (value) => setCalendars((current) => current.map((calendar) =>
            calendar.id === id ? { ...calendar, checked: value } : calendar
        ));
        update(checked);
        setSearchPage(1);
        try {
            await setCalendarVisibility(id, checked);
        } catch {
            update(!checked);
        }
    };

    const toggleCategory = (category, checked) => {
        setCategoryVisible(category, checked);
        setCategoryVisibility((current) => ({ ...current, [category]: checked }));
        setSearchPage(1);
    };

    const handleSearchChange = (value) => {
        setSearch(value);
        setSearchPage(1);
    };

    const openSearchResult = (event) => {
        setDate(new Date(`${event.date}T00:00:00`));
        setPreviewEvent(event);
        setSearch('');
        setSearchPage(1);
    };

    const removeCalendar = async (id) => {
        try {
            await deleteCalendar(id);
            setCalendars((current) => current.filter((calendar) => calendar.id !== id));
            setEvents((current) => current.filter((event) => event.calendarId !== id));
        } catch {
            // The request error is shown as a toast.
        }
    };

    const leaveCalendar = async (id) => {
        if (!currentUser?.id) return;
        try {
            await leaveCalendarRequest(id, currentUser.id);
            setCalendars((current) => current.filter((calendar) => calendar.id !== id));
            setEvents((current) => current.filter((event) => event.calendarId !== id));
        } catch {
            // The request error is shown as a toast.
        }
    };

    // Editing needs the members, which only the calendar details contain.
    const openCalendarModal = async (calendar = null) => {
        if (!calendar) {
            setEditingCalendar(null);
            setCalendarModal(true);
            return;
        }
        try {
            setEditingCalendar(await fetchCalendar(calendar.id));
            setCalendarModal(true);
        } catch {
            // The request error is shown as a toast.
        }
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
        onSearchChange: handleSearchChange,
        searchResults,
        searchLoading,
        searchResultCount: searchMatches.length,
        searchPage: currentSearchPage,
        searchPageCount,
        onSearchPageChange: setSearchPage,
        onSearchResult: openSearchResult,
        calendars,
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
                onLeaveCalendar: leaveCalendar,
                categoryVisibility,
                onToggleCategory: toggleCategory,
            }}
        >
            <div className="calendar-authors">
                <span>Authors:</span>
                <span className="calendar-author" role="img" aria-label={authorName}>
                    {authorName.trim().charAt(0).toUpperCase()}
                </span>
            </div>

            {calendarsError && (
                <div className="calendar-load-error" role="alert">
                    <span>{calendarsError}</span>
                    <button type="button" onClick={() => loadCalendars()}>Try again</button>
                </div>
            )}
            {eventsError && (
                <div className="calendar-load-error" role="alert">
                    <span>{eventsError}</span>
                    <button type="button" onClick={loadEvents}>Try again</button>
                </div>
            )}
            {syncNotice && (
                <div className="calendar-sync-notice" role="status">
                    <span>{syncNotice}</span>
                    <button type="button" onClick={() => setSyncNotice('')} aria-label="Dismiss">
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path d="m4 4 8 8m0-8-8 8" />
                        </svg>
                    </button>
                </div>
            )}

            <div className="calendar-view-area" aria-busy={busy}>
                {(busy) && (
                    <div className="calendar-skeleton" role="status" aria-label="Loading calendar events">
                        <span className="calendar-skeleton-label">Loading events…</span>
                        <div className="calendar-loading" aria-hidden="true" />
                        <div className="calendar-skeleton-grid" aria-hidden="true">
                            {Array.from({ length: 21 }, (_, index) => (
                                <div className="calendar-skeleton-day" key={index}>
                                    <span />
                                    {index % 3 === 0 && <i />}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {!hasVisibleCategory && (
                    <div className="calendar-category-empty" role="status">
                        Choose at least one category
                    </div>
                )}
                {!busy && !eventsError && hasVisibleCategory && visibleEvents.length === 0 && (
                    <div className="calendar-empty-state" role="status">
                        <div>
                            <strong>Nothing scheduled this {view}.</strong>
                            <span>Try another date or add something new.</span>
                        </div>
                        <button type="button" onClick={() => navigate(`/events/new?date=${toKey(date)}&view=${view}`)}>
                            Create event
                        </button>
                    </div>
                )}
                {!busy && view === 'week' && (
                    <WeekView date={date} events={visibleEvents}
                        onSelectDate={(selectedDate, position) => openSlot(selectedDate, position)}
                        onEditEvent={(event) => setPreviewEvent({
                            ...event,
                            readonly: event.readonly || !canManageEvent(event),
                        })} />
                )}
                {!busy && view === 'month' && (
                    <MonthView date={date} events={visibleEvents}
                        onSelectDate={(selectedDate, position) => openSlot(selectedDate, position)}
                        onEditEvent={(event) => setPreviewEvent({
                            ...event,
                            readonly: event.readonly || !canManageEvent(event),
                        })} />
                )}
                {!busy && view === 'year' && (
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
