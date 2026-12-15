import { useEffect, useRef, useState } from 'react';
import { useToday } from '../../hooks/useToday';
import { getMonthWeeks, getWeekdayLabels, isSameDay, toKey } from '../../utils/date';
import { groupEventsByDate } from '../../utils/groupEventsByDate';
import EventChip from './EventChip';
import './MonthView.css';

const shortMonthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });
const fullDateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

const MIN_ROW_HEIGHT = 96;
const CELL_CHROME = 42;
const CHIP_HEIGHT = 22;
const CHIP_GAP = 3;
const MOBILE_QUERY = '(max-width: 600px)';
const MOBILE_MAX_VISIBLE = 1;

function useMaxVisible(gridRef, weekCount) {
    const [maxVisible, setMaxVisible] = useState(2);

    useEffect(() => {
        const grid = gridRef.current;
        if (!grid) return undefined;

        const update = () => {
            if (window.matchMedia(MOBILE_QUERY).matches) {
                setMaxVisible(MOBILE_MAX_VISIBLE);
                return;
            }
            const rowHeight = Math.max(MIN_ROW_HEIGHT, grid.clientHeight / weekCount);
            const area = rowHeight - CELL_CHROME;
            setMaxVisible(Math.max(1, Math.floor((area + CHIP_GAP) / (CHIP_HEIGHT + CHIP_GAP))));
        };

        update();
        const observer = new ResizeObserver(update);
        observer.observe(grid);
        return () => observer.disconnect();
    }, [gridRef, weekCount]);

    return maxVisible;
}

// A day number and "+N more" open the week of that day, the free space of a day creates an event in it.
export default function MonthView({ date, events, onSelectDate, onOpenWeek, onEditEvent }) {
    const gridRef = useRef(null);

    const weeks = getMonthWeeks(date);
    const weekdays = getWeekdayLabels('short');
    const byDate = groupEventsByDate(events);
    const today = useToday();
    const maxVisible = useMaxVisible(gridRef, weeks.length);

    return (
        <section className="month-view" aria-label="Month view">
            <div className="month-weekdays" aria-hidden="true">
                {weekdays.map((weekday) => (
                    <div key={weekday}>{weekday}</div>
                ))}
            </div>

            <div
                ref={gridRef}
                className="month-grid scroll-rounded"
                style={{ '--weeks': weeks.length }}
            >
                {weeks.flat().map((day) => {
                    const key = toKey(day);
                    const dayEvents = byDate.get(key) ?? [];

                    const visible =
                        dayEvents.length <= maxVisible
                            ? dayEvents
                            : dayEvents.slice(0, Math.max(1, maxVisible - 1));
                    const hidden = dayEvents.length - visible.length;

                    const classes = ['month-cell'];
                    if (day.getMonth() !== date.getMonth()) classes.push('is-outside');
                    if (isSameDay(day, today)) classes.push('is-today');

                    return (
                        <div
                            key={key}
                            className={classes.join(' ')}
                            role="button"
                            tabIndex={0}
                            aria-label={`${fullDateFormatter.format(day)}${
                                dayEvents.length ? `, ${dayEvents.length} event(s)` : ''
                            }. Create an event`}
                            onClick={(event) => {
                                if (event.target.closest('.event-chip, button')) return;
                                onSelectDate?.(day, { x: event.clientX, y: event.clientY });
                            }}
                            onKeyDown={(e) => {
                                if (e.target !== e.currentTarget) return;
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    const cell = e.currentTarget.getBoundingClientRect();
                                    onSelectDate?.(day, { x: cell.left, y: cell.bottom });
                                }
                            }}
                        >
                            <button type="button" className="month-day-pill"
                                aria-label={`Open the week of ${fullDateFormatter.format(day)}`}
                                onClick={() => onOpenWeek?.(day)}>
                                <time dateTime={key}>
                                    {day.getDate() === 1
                                        ? `${shortMonthFormatter.format(day)} 1`
                                        : day.getDate()}
                                </time>
                            </button>
                            <div className="month-events">
                                {visible.map((event) => (
                                    <EventChip key={event.id} event={event} onClick={onEditEvent} />
                                ))}
                                {hidden > 0 && (
                                    <button type="button" className="month-more"
                                        onClick={() => onOpenWeek?.(day)}>
                                        +{hidden} more
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}