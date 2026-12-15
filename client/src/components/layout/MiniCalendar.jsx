import { useToday } from '../../hooks/useToday';
import { getMonthWeeks, getWeekdayLabels, isSameDay, toKey } from '../../utils/date';

const WEEKDAYS = getWeekdayLabels('narrow');
const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const fullDateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });

// The month of the date opened in the main calendar; a click on a day opens that day there.
export default function MiniCalendar({ date, onSelectDate }) {
    const today = useToday();
    const selected = date ?? today;

    return (
        <table className="mini-calendar">
            <caption className="mini-calendar-title">{monthFormatter.format(selected)}</caption>
            <thead>
                <tr>
                    {WEEKDAYS.map((day, index) => (
                        <th key={index} scope="col">{day}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {getMonthWeeks(selected).map((week) => (
                    <tr key={toKey(week[0])}>
                        {week.map((day) => {
                            const isToday = isSameDay(day, today);
                            const isSelected = isSameDay(day, selected);
                            const classes = ['mini-calendar-day'];
                            if (day.getMonth() !== selected.getMonth()) classes.push('is-outside');
                            if (isSelected) classes.push('is-selected');
                            if (isToday) classes.push('is-today');

                            return (
                                <td key={toKey(day)}>
                                    <button type="button" className={classes.join(' ')}
                                        onClick={() => onSelectDate?.(day)}
                                        aria-label={fullDateFormatter.format(day)}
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
