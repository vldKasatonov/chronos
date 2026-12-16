import { useToday } from '../../hooks/useToday';
import { LOCALE, getMonthWeeks, getWeekdayLabels, isSameDay, toKey } from '../../utils/date';
import { getDayFill } from '../../utils/dayFill';
import { groupEventsByDate } from '../../utils/groupEventsByDate';
import './MiniCalendar.css';

const WEEKDAYS = getWeekdayLabels(2);
const monthFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });
const fullDateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full' });

export default function MiniCalendar({ date, month, onSelectDate, dayTabIndex, min = '', events = [] }) {
    const today = useToday();
    const selected = date === undefined ? today : date;
    const byDate = groupEventsByDate(events);
    const shown = month ?? selected ?? today;

    return (
        <table className="mini-calendar">
            <caption className="mini-calendar-title">{monthFormatter.format(shown)}</caption>
            <thead>
                <tr>
                    {WEEKDAYS.map((day, index) => (
                        <th key={index} scope="col">{day}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {getMonthWeeks(shown).map((week) => (
                    <tr key={toKey(week[0])}>
                        {week.map((day) => {
                            const isToday = isSameDay(day, today);
                            const isSelected = Boolean(selected) && isSameDay(day, selected);
                            const classes = ['mini-calendar-day'];
                            if (day.getMonth() !== shown.getMonth()) classes.push('is-outside');
                            if (isSelected) classes.push('is-selected');
                            if (isToday) classes.push('is-today');
                            const dayEvents = byDate.get(toKey(day)) ?? [];
                            if (dayEvents.length) classes.push('has-events');
                            const isBlocked = toKey(day) < min;

                            return (
                                <td key={toKey(day)}>
                                    <button type="button" className={classes.join(' ')} tabIndex={dayTabIndex}
                                        style={isSelected && !isToday ? undefined : { background: getDayFill(dayEvents) }}
                                        onClick={isBlocked ? undefined : () => onSelectDate?.(day)}
                                        aria-disabled={isBlocked || undefined}
                                        aria-label={`${fullDateFormatter.format(day)}${
                                            dayEvents.length ? `, ${dayEvents.length} event(s)` : ''}`}
                                        aria-current={isToday ? 'date' : undefined}
                                        aria-pressed={isSelected}>
                                        {day.getDate()}
                                    </button>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
