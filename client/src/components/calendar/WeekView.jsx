import { useEffect, useRef, useState } from 'react';
import { LOCALE, getISOWeekNumber, getWeekDays, isSameDay, toKey } from '../../utils/date';
import { EVENT_COLORS } from '../../utils/eventColors';
import { groupEventsByDate } from '../../utils/groupEventsByDate';
import { layoutDayEvents } from '../../utils/calendarLayout';
import { formatShortPeriod, getShortPeriodParts, getStartTime } from '../../utils/eventPeriod';
import EventChip from './EventChip';
import EventCategoryIcon from './EventCategoryIcon';
import './WeekView.css';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const weekdayFormatter = new Intl.DateTimeFormat(LOCALE, { weekday: 'short' });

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
    const topRef = useRef(null);
    const now = useNow();
    // All seven days on every screen: narrow screens get narrow columns, not pages of days.
    const visibleDays = getWeekDays(date);
    const byDate = groupEventsByDate(events);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const weekNumber = getISOWeekNumber(date);

    useEffect(() => {
        const element = scrollRef.current;
        if (!element) return;
        const hourHeight = parseFloat(getComputedStyle(element).getPropertyValue('--hour-height')) || 48;
        element.scrollTop = hourHeight * 7;
    }, []);

    // The text of a long event stays visible under the header, whose height depends on the all-day events.
    useEffect(() => {
        const observer = new ResizeObserver(() => {
            scrollRef.current?.style.setProperty('--week-top-height', `${topRef.current?.offsetHeight ?? 0}px`);
        });
        observer.observe(topRef.current);
        return () => observer.disconnect();
    }, []);

    return (
        <section className="week-view" aria-label="Week view">
            <div className="week-scroll scroll-rounded" ref={scrollRef}>
                <div className="week-grid">
                    <div className="week-top" ref={topRef}>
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
                                const allDay = (byDate.get(toKey(day)) ?? []).filter((event) => !getStartTime(event));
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
                            const timed = (byDate.get(toKey(day)) ?? []).filter(getStartTime);
                            const layout = layoutDayEvents(timed, toKey(day));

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
                                        onSelectDate?.(selected);
                                    }}
                                >
                                    {timed.map((event) => {
                                        const colors = EVENT_COLORS[event.color] ?? EVENT_COLORS.blue;
                                        const position = layout.get(event.id);
                                        const { start, end } = position;
                                        const width = 100 / position.columnCount;

                                        return (
                                            <div
                                                key={event.id}
                                                className={`week-event week-event-${event.category ?? 'arrangement'} ${event.completed ? 'is-completed' : ''} ${position.startsBefore ? 'is-continued' : ''} ${position.endsAfter ? 'is-continuing' : ''}`}
                                                title={`${formatShortPeriod(event)} - ${event.title}`}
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
                                                <div className="week-event-text">
                                                    <strong>
                                                        <EventCategoryIcon category={event.category} completed={event.completed} />
                                                        {event.reminderTime && (
                                                            <span className="week-event-moment">{event.reminderTime} </span>
                                                        )}
                                                        {event.title}
                                                    </strong>
                                                    {!event.reminderTime && (
                                                        <p>
                                                            {getShortPeriodParts(event).map((part) => <span key={part}>{part} </span>)}
                                                        </p>
                                                    )}
                                                </div>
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
