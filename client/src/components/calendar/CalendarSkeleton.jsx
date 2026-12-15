import { getMonthWeeks, getWeekDays, toKey } from '../../utils/date';
import MonthView from './MonthView';
import WeekView from './WeekView';
import YearView from './YearView';
import './CalendarSkeleton.css';

const placeholder = (day, id, start = '', end = '') => ({
    id: `placeholder-${id}`,
    date: toKey(day),
    title: ' ',
    category: 'meeting',
    color: 'blue',
    start,
    end,
});

// Day index, start and end of the empty blocks in the week.
const WEEK_BLOCKS = [[0, '09:00', '10:30'], [1, '12:00', '13:00'], [3, '10:00', '12:00'], [4, '14:00', '15:00'], [6, '11:00', '12:30']];
const MONTH_BLOCKS = [1, 5, 10, 12, 18, 22, 26];
// Without a handler the events are not buttons and look different on phones.
const noop = () => {};

// The same views with empty shapes instead of numbers and events, so nothing moves when the data arrives.
export default function CalendarSkeleton({ view, date }) {
    const weekDays = getWeekDays(date);
    const monthDays = getMonthWeeks(date).flat();

    return (
        <div className="calendar-skeleton">
            <span className="calendar-skeleton-label" role="status">Loading events…</span>
            <div className="calendar-skeleton-view" aria-hidden="true" inert>
                {view === 'week' && (
                    <WeekView date={date} events={WEEK_BLOCKS.map(([day, start, end]) =>
                        placeholder(weekDays[day], day, start, end))} />
                )}
                {view === 'month' && (
                    <MonthView date={date} onEditEvent={noop}
                        events={MONTH_BLOCKS.map((day) => placeholder(monthDays[day], day))} />
                )}
                {view === 'year' && <YearView date={date} events={[]} />}
            </div>
        </div>
    );
}
