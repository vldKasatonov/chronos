import { useState } from 'react';
import { getMonthWeeks, getWeekdayLabels, isSameDay, toKey } from '../../utils/date';
import { EVENT_COLORS, groupEventsByDate } from '../../data/sampleEvents';
import './YearView.css';

const MONTHS = Array.from({ length: 12 }, (_, month) => month);
const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long' });
const fullDateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

export default function YearView({ date, events, onSelectDate }) {
    const year = date.getFullYear();
    const weekdays = getWeekdayLabels('narrow');
    const byDate = groupEventsByDate(events);
    const [today] = useState(() => new Date());

    return (
        <section className="year-view themed-scrollbar" aria-label="Year view">
            <div className="year-grid">
                {MONTHS.map((month) => {
                    const monthDate = new Date(year, month, 1);
                    const monthName = monthFormatter.format(monthDate);

                    return (
                        <div key={month} className="year-month">
                            <button
                                type="button"
                                className="year-month-title"
                                onClick={() => onSelectDate(monthDate, 'month')}
                            >
                                {monthName}
                            </button>

                            <table className="year-table" aria-label={`${monthName} ${year}`}>
                                <thead>
                                    <tr>
                                        {weekdays.map((weekday, index) => (
                                            <th key={index} scope="col">{weekday}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {getMonthWeeks(monthDate).map((week) => (
                                        <tr key={toKey(week[0])}>
                                            {week.map((day) => {
                                                if (day.getMonth() !== month) {
                                                    return <td key={toKey(day)} />;
                                                }

                                                const dayEvents = byDate.get(toKey(day)) ?? [];
                                                const dotColor = dayEvents.length
                                                    ? (EVENT_COLORS[dayEvents[0].color] ?? EVENT_COLORS.blue).bg
                                                    : null;
                                                const classes = ['year-day'];
                                                if (isSameDay(day, today)) classes.push('is-today');

                                                return (
                                                    <td key={toKey(day)}>
                                                        <button
                                                            type="button"
                                                            className={classes.join(' ')}
                                                            onClick={() => onSelectDate(day, 'week')}
                                                            aria-label={`${fullDateFormatter.format(day)}${
                                                                dayEvents.length
                                                                    ? `, ${dayEvents.length} ${dayEvents.length === 1 ? 'event' : 'events'}`
                                                                    : ''
                                                            }`}
                                                        >
                                                            {day.getDate()}
                                                            {dotColor && (
                                                                <span
                                                                    className="year-dot"
                                                                    style={{ background: dotColor }}
                                                                />
                                                            )}
                                                        </button>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
