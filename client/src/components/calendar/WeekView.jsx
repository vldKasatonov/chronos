import { useEffect, useRef, useState } from 'react';
import { getISOWeekNumber, getWeekDays, isSameDay, toKey } from '../../utils/date';
import { EVENT_COLORS } from '../../utils/eventColors';
import { groupEventsByDate } from '../../utils/groupEventsByDate';
import { layoutOverlappingEvents } from '../../utils/calendarLayout';
import EventChip from './EventChip';
import EventCategoryIcon from './EventCategoryIcon';
import './WeekView.css';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const weekdayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });

const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

function useNow() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(id);
    }, []);

    return now;
}

export default function WeekView({ date, events, onSelectDate, onEditEvent }) {
    const scrollRef = useRef(null);
    const now = useNow();
    const days = getWeekDays(date);
    const weekKey = toKey(days[0]);
    const selectedDayIndex = days.findIndex((day) => isSameDay(day, date));
    const initialDayOffset = Math.max(0, Math.min(4, selectedDayIndex - 1));
    const [daySelection, setDaySelection] = useState({
        week: weekKey,
        offset: initialDayOffset,
    });
    const dayOffset = daySelection.week === weekKey ? daySelection.offset : 0;
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
    );
    const visibleDays = isMobile ? days.slice(dayOffset, dayOffset + 3) : days;
    const byDate = groupEventsByDate(events);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const weekNumber = getISOWeekNumber(date);

    useEffect(() => {
        const element = scrollRef.current;
        if (!element) return;
        const hourHeight = parseFloat(getComputedStyle(element).getPropertyValue('--hour-height')) || 48;
        element.scrollTop = hourHeight * 7;
    }, []);

    useEffect(() => {
        const media = window.matchMedia('(max-width: 640px)');
        const updateViewport = () => setIsMobile(media.matches);
        media.addEventListener?.('change', updateViewport);
        return () => media.removeEventListener?.('change', updateViewport);
    }, []);

    const firstVisibleDay = days[dayOffset];
    const lastVisibleDay = days[Math.min(dayOffset + 2, days.length - 1)];
    const rangeLabel = `${weekdayFormatter.format(firstVisibleDay)}–${weekdayFormatter.format(lastVisibleDay)}, days ${dayOffset + 1}–${Math.min(dayOffset + 3, 7)} of 7`;

    return (
        <section className="week-view" aria-label="Week view">
            <nav className="week-mobile-nav" aria-label="Days in the selected week">
                <button type="button" aria-label="Show previous days" disabled={dayOffset === 0}
                    onClick={() => setDaySelection({ week: weekKey, offset: Math.max(0, dayOffset - 1) })}>
                    <span aria-hidden="true">‹</span> Previous
                </button>
                <span aria-live="polite">{rangeLabel}</span>
                <button type="button" aria-label="Show next days" disabled={dayOffset >= 4}
                    onClick={() => setDaySelection({ week: weekKey, offset: Math.min(4, dayOffset + 1) })}>
                    Next <span aria-hidden="true">›</span>
                </button>
            </nav>
            <div className="week-scroll themed-scrollbar" ref={scrollRef}>
                <div className="week-grid">
                    <div className="week-top">
                        <div className="week-row">
                            <div className="week-number" aria-label={`ISO week ${weekNumber}`}>
                                W{weekNumber}
                            </div>
                            {visibleDays.map((day) => {
                                const isToday = isSameDay(day, now);
                                return (
                                    <div key={toKey(day)} className="week-head-cell">
                                        <div
                                            className={`week-day-pill ${isToday ? 'is-today' : ''}`}
                                            aria-current={isToday ? 'date' : undefined}
                                        >
                                            <span className="week-day-name">{weekdayFormatter.format(day)}</span>
                                            <span className="week-day-num">{day.getDate()}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="week-row week-allday">
                            <div className="week-allday-label">All day</div>
                            {visibleDays.map((day) => {
                                const allDay = (byDate.get(toKey(day)) ?? []).filter((event) => !event.start);
                                return (
                                    <div key={toKey(day)} className="week-allday-cell">
                                        {allDay.map((event) => (
                                            <EventChip key={event.id} event={event} onClick={onEditEvent} />
                                        ))}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="week-row">
                        <div className="week-hours" aria-hidden="true">
                            {HOURS.map((hour) => (
                                <div key={hour} className="week-hour-label">
                                    {hour > 0 && <span>{String(hour).padStart(2, '0')}:00</span>}
                                </div>
                            ))}
                        </div>

                        {visibleDays.map((day) => {
                            const isToday = isSameDay(day, now);
                            const timed = (byDate.get(toKey(day)) ?? []).filter((event) => event.start);
                            const layout = layoutOverlappingEvents(timed);

                            return (
                                <div
                                    key={toKey(day)}
                                    className={`week-col ${isToday ? 'is-today' : ''}`}
                                    onClick={(event) => {
                                        if (event.target.closest('.week-event')) return;
                                        const bounds = event.currentTarget.getBoundingClientRect();
                                        const ratio = (event.clientY - bounds.top) / bounds.height;
                                        const hour = Math.max(0, Math.min(23, Math.floor(ratio * 24)));
                                        const selected = new Date(day);
                                        selected.setHours(hour, 0, 0, 0);
                                        onSelectDate?.(selected, { x: event.clientX, y: event.clientY });
                                    }}
                                >
                                    {timed.map((event) => {
                                        const start = toMinutes(event.start);
                                        const end = Math.max(toMinutes(event.end), start + 30);
                                        const colors = EVENT_COLORS[event.color] ?? EVENT_COLORS.blue;
                                        const position = layout.get(event.id) ?? { column: 0, columnCount: 1 };
                                        const width = 100 / position.columnCount;

                                        return (
                                            <div
                                                key={event.id}
                                                className={`week-event week-event-${event.category ?? 'meeting'} ${event.completed ? 'is-completed' : ''}`}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() => onEditEvent?.(event)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        onEditEvent?.(event);
                                                    }
                                                }}
                                                style={{
                                                    top: `calc(var(--hour-height) * ${start / 60})`,
                                                    height: `calc(var(--hour-height) * ${(end - start) / 60})`,
                                                    width: `calc(${width}% - 6px)`,
                                                    left: `calc(${position.column * width}% + 3px)`,
                                                    right: 'auto',
                                                    '--event-bg': colors.bg,
                                                    '--event-fg': colors.fg,
                                                }}
                                            >
                                                <strong>
                                                    <EventCategoryIcon category={event.category} completed={event.completed} />
                                                    {event.title}
                                                </strong>
                                                <span>{event.start}&ndash;{event.end}</span>
                                            </div>
                                        );
                                    })}

                                    {isToday && (
                                        <div
                                            className="week-now"
                                            style={{ top: `calc(var(--hour-height) * ${nowMinutes / 60})` }}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
