import { useEffect, useRef, useState } from 'react';
import { getMonthWeeks, getWeekdayLabels, isSameDay, toKey } from '../../utils/date';
import { groupEventsByDate } from '../../data/sampleEvents';
import EventChip from './EventChip';
import DayActionModal from './DayActionModal';
import DayDetails from './DayDetails';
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

export default function MonthView({ date, events, onSelectDate, onEditEvent }) {
    const gridRef = useRef(null);
    const [dayActionDate, setDayActionDate] = useState(null);
    const [dayActionPosition, setDayActionPosition] = useState(null);
    const [detailsDate, setDetailsDate] = useState(null);

    const weeks = getMonthWeeks(date);
    const weekdays = getWeekdayLabels('short');
    const byDate = groupEventsByDate(events);
    const [today] = useState(() => new Date());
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
                className="month-grid themed-scrollbar"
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
                                dayEvents.length
                                    ? `, ${dayEvents.length} ${dayEvents.length === 1 ? 'event' : 'events'}`
                                    : ''
                            }. Choose to create an event or view all events`}
                            onClick={(event) => {
                                if (event.target.closest('.event-chip')) return;
                                setDayActionDate(day);
                                setDayActionPosition({ x: event.clientX, y: event.clientY });
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setDayActionDate(day);
                                }
                            }}
                        >
                            <time className="month-day-pill" dateTime={key}>
                                {day.getDate() === 1
                                    ? `${shortMonthFormatter.format(day)} 1`
                                    : day.getDate()}
                            </time>
                            <div className="month-events">
                                {visible.map((event) => (
                                    <EventChip key={event.id} event={event} onClick={onEditEvent} />
                                ))}
                                {hidden > 0 && <span className="month-more">+{hidden} more</span>}
                            </div>
                        </div>
                    );
                })}
            </div>
            {dayActionDate && (
                <DayActionModal
                    date={dayActionDate}
                    eventCount={byDate.get(toKey(dayActionDate))?.length ?? 0}
                    onCreate={() => {
                        const selectedDate = dayActionDate;
                        const position = dayActionPosition;
                        setDayActionDate(null);
                        onSelectDate?.(selectedDate, position);
                    }}
                    onViewEvents={() => {
                        setDetailsDate(dayActionDate);
                        setDayActionDate(null);
                    }}
                    onClose={() => setDayActionDate(null)}
                />
            )}
            {detailsDate && (
                <DayDetails
                    date={detailsDate}
                    events={byDate.get(toKey(detailsDate)) ?? []}
                    onClose={() => setDetailsDate(null)}
                    onEditEvent={(event) => {
                        setDetailsDate(null);
                        onEditEvent?.(event);
                    }}
                />
            )}
        </section>
    );
}