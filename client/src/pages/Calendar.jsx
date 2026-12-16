import { useEffect, useEffectEvent, useRef, useState } from 'react';
import AppLayout from '../components/layout/AppLayout';
import WeekView from '../components/calendar/WeekView';
import MonthView from '../components/calendar/MonthView';
import YearView from '../components/calendar/YearView';
import EventModal from '../components/calendar/EventModal';
import EventPreview from '../components/calendar/EventPreview';
import ParticipantsModal from '../components/calendar/ParticipantsModal';
import CalendarInfo from '../components/layout/CalendarInfo';
import CalendarModal from '../components/layout/CalendarModal';
import CalendarParticipantsModal from '../components/layout/CalendarParticipantsModal';
import { getCurrentUser, syncTimeZone } from '../api/auth';
import { useAuth } from '../context/AuthContext.js';
import { getCategoryVisibility, setCategoryVisible } from '../api/categoryPreferences';
import {
    applyParticipantChanges,
    createCalendar,
    deleteCalendar,
    fetchCalendar,
    fetchCalendars,
    getCalendarParticipants,
    leaveCalendar as leaveCalendarRequest,
    planParticipantChanges,
    setCalendarVisibility,
    updateCalendar,
} from '../api/calendars';
import {
    createEvent,
    deleteEvent,
    fetchEvent,
    fetchVisibleEvents,
    searchEvents,
    setTaskCompleted,
    updateAttendees,
    updateEvent,
} from '../api/events';
import { respondToInvitation } from '../api/invitations';
import { formatPeriodTitle, getLoadedRange, getNextHalfHour, shiftDate, toKey, toTimeKey } from '../utils/date';
import { filterVisibleEvents } from '../utils/eventFilters';
import { EVENT_CATEGORY_OPTIONS } from '../data/eventCategories';
import './Calendar.css';

const SEARCH_MAX_RESULTS = 50;
const SEARCH_DELAY_MS = 500;
const SYNC_INTERVAL_MS = 5000;

const mergeSaved = (previous, saved) => ({
    ...saved,
    owner: saved.owner ?? previous?.owner ?? null,
    ownerName: saved.ownerName ?? previous?.ownerName ?? null,
    ownerAvatar: saved.ownerAvatar ?? previous?.ownerAvatar ?? null,
});

const isNotFound = (error) => error?.response?.status === 404 || error?.response?.status === 403;

const MONTH_EVENT_HOUR = 9;
const atHour = (day, hour) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);

export default function Calendar() {
    const { user: authUser } = useAuth();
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
    const [participantsCalendar, setParticipantsCalendar] = useState(null);
    const [calendarInfo, setCalendarInfo] = useState(null);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [categoryVisibility, setCategoryVisibility] = useState(getCategoryVisibility);
    const [eventsLoad, setEventsLoad] = useState({ key: null, error: '' });
    const [previewEvent, setPreviewEvent] = useState(null);
    const [participantsEvent, setParticipantsEvent] = useState(null);
    const [syncNotice, setSyncNotice] = useState('');
    const [searchResult, setSearchResult] = useState({ key: '', matches: [], failed: false });
    const eventsRequestRef = useRef(0);
    const previewEventRef = useRef(null);
    const mountedRef = useRef(true);
    const currentUser = getCurrentUser();

    useEffect(() => {
        previewEventRef.current = previewEvent;
    }, [previewEvent]);

    const canManageEvent = (event) => {
        if (!event || event.readonly || event.calendarId === 'holidays') return false;
        const calendar = calendars.find((item) => item.id === event.calendarId);
        return ['owner', 'editor'].includes(calendar?.role);
    };

    const withAccess = (event) => ({ ...event, readonly: event.readonly || !canManageEvent(event) });

    const loadCalendars = async ({ silent = false } = {}) => {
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

    const checkedCalendarsKey = calendars.map((calendar) => `${calendar.id}:${calendar.checked}`).join('|');
    const eventsKey = `${view}|${toKey(date)}|${checkedCalendarsKey}`;
    const loadingEvents = eventsLoad.key !== eventsKey;
    const eventsError = loadingEvents ? '' : eventsLoad.error;

    const loadEvents = async ({ silent = false } = {}) => {
        const requestId = ++eventsRequestRef.current;
        const key = eventsKey;
        const range = getLoadedRange(view, date);
        const activeCalendarIds = calendars
            .filter((calendar) => calendar.checked !== false)
            .map((calendar) => calendar.id);
        try {
            const nextEvents = await fetchVisibleEvents({
                from: range.from,
                to: range.to,
                calendarIds: activeCalendarIds,
                silent,
            });
            if (requestId !== eventsRequestRef.current) return null;
            setEvents(nextEvents);
            setEventsLoad({ key, error: '' });
            return nextEvents;
        } catch {
            if (requestId === eventsRequestRef.current) {
                setEventsLoad((current) => (silent && current.key === key
                    ? current
                    : { key, error: 'Events could not be loaded' }));
            }
            return null;
        }
    };

    const retryEvents = () => {
        setEventsLoad({ key: null, error: '' });
        loadEvents();
    };

    const retryCalendars = () => {
        setCalendarsError('');
        loadCalendars();
    };

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        params.set('view', view);
        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    }, [view]);

    useEffect(() => {
        const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DELAY_MS);
        return () => window.clearTimeout(timeout);
    }, [search]);

    useEffect(() => {
        syncTimeZone();
    }, []);

    const reloadCalendars = useEffectEvent(() => loadCalendars());
    const reloadEvents = useEffectEvent((options) => loadEvents(options));
    const openWithAccess = useEffectEvent((event) => setPreviewEvent(withAccess(event)));

    const openCreateModal = (start) => {
        if (!calendarsLoading && !calendars.length) return;
        setEventModal({ date: toKey(start), start: toTimeKey(start), event: null });
    };
    const createFromShortcut = useEffectEvent(() => openCreateModal(getNextHalfHour(date)));

    const region = authUser?.region;
    useEffect(() => {
        reloadCalendars();
    }, [region]);

    useEffect(() => {
        reloadEvents();
    }, [eventsKey]);

    useEffect(() => {
        if (calendarsLoading) return undefined;
        const params = new URLSearchParams(window.location.search);
        const linkedId = params.get('event');
        if (!linkedId) return undefined;
        params.delete('event');
        window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);

        let active = true;
        fetchEvent(linkedId, { silent: true })
            .then((event) => {
                if (!active) return;
                setDate(new Date(`${event.date}T00:00:00`));
                openWithAccess(event);
            })
            .catch(() => {
                if (active) setSyncNotice('This event is not available');
            });
        return () => {
            active = false;
        };
    }, [calendarsLoading]);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        const sync = async () => {
            const active = () => mountedRef.current;
            if (document.visibilityState === 'hidden') return;
            const nextCalendars = await loadCalendars({ silent: true });
            if (!active() || !nextCalendars) return;
            const nextIds = new Set(nextCalendars.map((calendar) => calendar.id));
            const removedCalendar = calendars.find((calendar) => !calendar.fixed && !nextIds.has(calendar.id));
            if (removedCalendar) setSyncNotice(`The calendar "${removedCalendar.name}" is no longer available`);

            const nextEvents = await reloadEvents({ silent: true });
            const opened = previewEventRef.current;
            if (!active() || !nextEvents || !opened || opened.calendarId === 'holidays') return;
            if (nextEvents.some((event) => event.id === opened.id)) return;
            try {
                await fetchEvent(opened.id, { silent: true });
            } catch (error) {
                if (active() && isNotFound(error) && previewEventRef.current?.id === opened.id) {
                    setPreviewEvent(null);
                    setSyncNotice('This event was removed');
                }
            }
        };
        const interval = window.setInterval(sync, SYNC_INTERVAL_MS);
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') sync();
        };
        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [calendars, view, date]);

    useEffect(() => {
        const handleShortcut = (event) => {
            if (event.code !== 'KeyE' || event.repeat) return;
            if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
            const typing = event.target?.closest?.(
                'input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable="true"]'
            );
            if (typing || document.querySelector('form, [role="dialog"], [role="alertdialog"]')) return;
            event.preventDefault();
            createFromShortcut();
        };
        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, []);

    const activeCalendarIds = new Set(
        calendars.filter((calendar) => calendar.checked !== false).map((calendar) => calendar.id)
    );
    const activeCalendarKey = [...activeCalendarIds].sort().join('|');
    const activeCategoryKey = EVENT_CATEGORY_OPTIONS
        .filter(({ value }) => categoryVisibility[value] !== false)
        .map(({ value }) => value)
        .join('|');
    const knownCalendarIds = new Set(calendars.map((calendar) => calendar.id));
    const visibilityFilter = { calendarIds: activeCalendarIds, knownCalendarIds, categoryVisibility };
    const visibleEvents = filterVisibleEvents(events, visibilityFilter);
    const searchKey = debouncedSearch && activeCalendarKey && activeCategoryKey
        ? [debouncedSearch, activeCalendarKey, activeCategoryKey].join('\n')
        : '';
    const searchMatches = searchKey && searchResult.key === searchKey
        ? filterVisibleEvents(searchResult.matches, visibilityFilter)
        : [];
    const searchRequestLoading = Boolean(searchKey) && searchResult.key !== searchKey;
    const searchLoading = Boolean(search.trim()) && (search.trim() !== debouncedSearch || searchRequestLoading);
    const searchFailed = Boolean(searchKey) && searchResult.key === searchKey && searchResult.failed;
    const busy = loadingEvents || calendarsLoading;
    const shownEvents = busy ? [] : visibleEvents;

    useEffect(() => {
        if (!searchKey) return undefined;
        let active = true;
        searchEvents(debouncedSearch, {
            calendarIds: activeCalendarKey.split('|'),
            categories: activeCategoryKey.split('|'),
        })
            .then((items) => {
                if (active) setSearchResult({ key: searchKey, matches: items, failed: false });
            })
            .catch(() => {
                if (active) setSearchResult({ key: searchKey, matches: [], failed: true });
            });
        return () => {
            active = false;
        };
    }, [searchKey, debouncedSearch, activeCalendarKey, activeCategoryKey]);

    const handleSelectDate = (nextDate, nextView) => {
        setDate(nextDate);
        setView(nextView);
    };

    const saveEventModal = async (values) => {
        const original = eventModal?.event ?? null;
        if (original) await updateEvent(original.id, values);
        else await createEvent(values);
        setEventModal(null);
        await loadEvents({ silent: true });
    };

    const saveParticipants = async (attendees) => {
        const saved = mergeSaved(participantsEvent, await updateAttendees(participantsEvent, attendees));
        setEvents((current) => current.map((event) => event.id === saved.id ? saved : event));
        setParticipantsEvent(null);
        setPreviewEvent(withAccess(saved));
    };

    const removeEvent = async (event) => {
        try {
            await deleteEvent(event.id);
        } catch {
            return;
        }
        setEvents((current) => current.filter((item) => item.id !== event.id));
        setPreviewEvent(null);
        loadEvents({ silent: true });
    };

    const applyParticipants = async (id, before, after) => {
        const failed = await applyParticipantChanges(id, planParticipantChanges(before, after));
        if (failed.length) {
            setSyncNotice(`Access was not updated for: ${failed.map((change) => change.email).join(', ')}`);
        }
    };

    const saveCalendarParticipants = async (participants) => {
        const { id } = participantsCalendar;
        await applyParticipants(id, getCalendarParticipants(participantsCalendar), participants);
        setParticipantsCalendar(null);
        loadCalendarInfo(id);
    };

    const saveCalendar = async (values) => {
        const fields = { name: values.name, description: values.description, color: values.color };
        const saved = editingCalendar
            ? await updateCalendar(editingCalendar.id, fields)
            : await createCalendar(fields);
        if (!editingCalendar) await applyParticipants(saved.id, [], values.participants ?? []);
        setCalendarModal(false);
        setCalendarInfo(null);
        setEditingCalendar(null);
        await loadCalendars();
        if (!editingCalendar) return;
        loadEvents({ silent: true });
    };

    const toggleCalendar = async (id, checked) => {
        const update = (value) => setCalendars((current) => current.map((calendar) =>
            calendar.id === id ? { ...calendar, checked: value } : calendar
        ));
        update(checked);
        try {
            await setCalendarVisibility(id, checked);
        } catch {
            update(!checked);
        }
    };

    const toggleCategory = (category, checked) => {
        setCategoryVisible(category, checked);
        setCategoryVisibility((current) => ({ ...current, [category]: checked }));
    };

    const openSearchResult = (event) => {
        setDate(new Date(`${event.date}T00:00:00`));
        setPreviewEvent(withAccess(event));
        setSearch('');
    };

    const removeCalendar = async (id) => {
        try {
            await deleteCalendar(id);
            setCalendars((current) => current.filter((calendar) => calendar.id !== id));
            setEvents((current) => current.filter((event) => event.calendarId !== id));
        } catch {
        }
    };

    const leaveCalendar = async (id) => {
        if (!currentUser?.id) return;
        try {
            await leaveCalendarRequest(id, currentUser.id);
            setCalendars((current) => current.filter((calendar) => calendar.id !== id));
            setEvents((current) => current.filter((event) => event.calendarId !== id));
        } catch {
        }
    };

    const loadCalendarInfo = async (id) => {
        try {
            const details = await fetchCalendar(id);
            setCalendarInfo((current) => (current?.id === id ? { id, details } : current));
        } catch {
            setCalendarInfo((current) => (current?.id === id ? null : current));
        }
    };

    const openCalendarInfo = (calendar) => {
        setCalendarInfo({ id: calendar.id, details: null });
        if (calendar.type !== 'holidays') loadCalendarInfo(calendar.id);
    };

    const openedCalendar = calendarInfo && calendars.find((calendar) => calendar.id === calendarInfo.id);

    const openCalendarParticipants = async (calendar) => {
        try {
            setParticipantsCalendar(await fetchCalendar(calendar.id));
        } catch {
        }
    };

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
        }
    };

    const changeTaskCompletion = async (completed) => {
        const opened = previewEvent;
        if (opened?.category !== 'task' || opened.readonly) return;
        try {
            const saved = mergeSaved(opened, await setTaskCompleted(opened.id, completed));
            setEvents((current) => current.map((event) => event.id === saved.id ? saved : event));
            setPreviewEvent(withAccess(saved));
        } catch {
        }
    };

    const respondToPreviewInvitation = async (status) => {
        const opened = previewEvent;
        if (!opened?.myStatus) return;
        try {
            const saved = await respondToInvitation(opened.id, status);
            setPreviewEvent((current) => current?.id === opened.id
                ? { ...current, myStatus: saved.myStatus ?? status, attendees: saved.attendees }
                : current);
            await loadEvents({ silent: true });
        } catch {
        }
    };

    const headerProps = {
        title: formatPeriodTitle(view, date),
        view,
        onViewChange: setView,
        onPrev: () => setDate((current) => shiftDate(view, current, -1)),
        onNext: () => setDate((current) => shiftDate(view, current, 1)),
        onToday: () => setDate(new Date()),
        onCreateEvent: () => openCreateModal(getNextHalfHour(date)),
        search,
        onSearchChange: setSearch,
        searchResults: searchMatches.slice(0, SEARCH_MAX_RESULTS),
        searchLoading,
        searchFailed,
        hasMoreResults: searchMatches.length > SEARCH_MAX_RESULTS,
        onSearchResult: openSearchResult,
        calendars,
    };

    return (
        <AppLayout
            headerProps={headerProps}
            sidebarProps={{
                date,
                events: visibleEvents,
                onSelectDate: (day) => handleSelectDate(day, 'week'),
                calendars,
                onCreateCalendar: () => openCalendarModal(),
                onToggleCalendar: toggleCalendar,
                onOpenCalendar: openCalendarInfo,
                categoryVisibility,
                onToggleCategory: toggleCategory,
            }}
        >
            {calendarsError && (
                <div className="calendar-load-error" role="alert">
                    <span>{calendarsError}</span>
                    <button type="button" onClick={retryCalendars}>Try again</button>
                </div>
            )}
            {eventsError && (
                <div className="calendar-load-error" role="alert">
                    <span>{eventsError}</span>
                    <button type="button" onClick={retryEvents}>Try again</button>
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
                {busy && <span className="calendar-loading" role="status">Loading events…</span>}
                {view === 'week' && (
                    <WeekView date={date} events={shownEvents}
                        onSelectDate={openCreateModal}
                        onEditEvent={(event) => setPreviewEvent(withAccess(event))} />

                )}
                {view === 'month' && (
                    <MonthView date={date} events={shownEvents}
                        onSelectDate={(selectedDate) => openCreateModal(atHour(selectedDate, MONTH_EVENT_HOUR))}
                        onOpenWeek={(selectedDate) => handleSelectDate(selectedDate, 'week')}
                        onEditEvent={(event) => setPreviewEvent(withAccess(event))} />

                )}
                {view === 'year' && (
                    <YearView date={date} events={shownEvents} onSelectDate={handleSelectDate} />
                )}
            </div>

            {eventModal && !calendarsLoading && (
                <EventModal
                    date={eventModal.date}
                    defaults={{ start: eventModal.start }}
                    event={eventModal.event}
                    calendars={calendars}
                    onSave={saveEventModal}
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
                    onEditParticipants={(event) => {
                        setPreviewEvent(null);
                        setParticipantsEvent(event);
                    }}
                    onDelete={removeEvent}
                    onToggleCompleted={changeTaskCompletion}
                    onRespond={respondToPreviewInvitation}
                    onClose={() => setPreviewEvent(null)}
                />
            )}
            {participantsEvent && (
                <ParticipantsModal
                    event={participantsEvent}
                    onSave={saveParticipants}
                    onClose={() => {
                        setParticipantsEvent(null);
                        setPreviewEvent(participantsEvent);
                    }}
                />
            )}
            {openedCalendar && !calendarModal && !participantsCalendar && (
                <CalendarInfo
                    calendar={openedCalendar}
                    details={calendarInfo.details}
                    currentUserId={currentUser?.id}
                    onClose={() => setCalendarInfo(null)}
                    onEdit={openCalendarModal}
                    onEditParticipants={openCalendarParticipants}
                    onDelete={removeCalendar}
                    onLeave={leaveCalendar}
                />
            )}
            {participantsCalendar && (
                <CalendarParticipantsModal
                    calendar={participantsCalendar}
                    onSave={saveCalendarParticipants}
                    onClose={() => setParticipantsCalendar(null)}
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
