import { useToday } from '../../hooks/useToday';
import Button from '../Button';
import EventCategoryIcon from '../calendar/EventCategoryIcon';
import { EVENT_CATEGORY_OPTIONS } from '../../data/eventCategories';
import { EVENT_COLORS } from '../../utils/eventColors';
import { getMonthWeeks, getWeekdayLabels, isSameDay } from '../../utils/date';
import './Sidebar.css';

const WEEKDAYS = getWeekdayLabels('narrow'); 

function MiniCalendar() {
    const today = useToday();
    const weeks = getMonthWeeks(today);
    const title = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(today);

    return (
        <table className="mini-calendar">
            <caption className="mini-calendar-title">{title}</caption>
            <thead>
                <tr>
                    {WEEKDAYS.map((day, index) => (
                        <th key={index} scope="col">{day}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {weeks.map((week) => (
                    <tr key={week[0].getTime()}>
                        {week.map((day) => {
                            const classes = ['mini-calendar-day'];
                            if (day.getMonth() !== today.getMonth()) classes.push('is-outside');
                            if (isSameDay(day, today)) classes.push('is-today');

                            return (
                                <td key={day.getTime()}>
                                    <span className={classes.join(' ')}>{day.getDate()}</span>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function CalendarList({ id, title, items, onToggle, onOpen, emptyText }) {
    return (
        <section aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="sidebar-heading">{title}</h2>
            <ul className="sidebar-card">
                {items.length === 0 && emptyText && (
                    <li className="sidebar-calendar-empty">{emptyText}</li>
                )}
                {items.map((item) => (
                    <li key={item.id} className="sidebar-calendar">
                        <input type="checkbox" checked={item.checked !== false}
                            onChange={(event) => onToggle?.(item.id, event.target.checked)}
                            disabled={item.canBeHidden === false}
                            title={item.canBeHidden === false ? 'The main calendar is always visible' : undefined}
                            aria-label={`Show ${item.name}`} />
                        <button type="button" className="sidebar-calendar-button" aria-haspopup="dialog"
                            onClick={() => onOpen?.(item)} title={item.name}>
                            <span className="sidebar-calendar-dot"
                                style={{ background: item.colorHex ?? (EVENT_COLORS[item.color] ?? EVENT_COLORS.blue).bg }} />
                            <span className="sidebar-check-name">{item.name}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function Sidebar({
    isOpen,
    onClose,
    calendars = [],
    onCreateCalendar,
    onToggleCalendar,
    onOpenCalendar,
    categoryVisibility = {},
    onToggleCategory,
}) {
    const shownCategories = EVENT_CATEGORY_OPTIONS.filter(({ value }) => categoryVisibility[value] !== false);
    // The last shown category can't be turned off, otherwise the calendar would be empty.
    const isLastShown = (category) => shownCategories.length === 1 && shownCategories[0].value === category;

    return (
        <aside id="app-sidebar" className={`sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Sidebar">
            <button
                type="button"
                className="sidebar-menu-button"
                onClick={onClose}
                aria-label="Close menu"
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>

            <div className="mini-calendar-card">
                <MiniCalendar />
            </div>

            <div className="sidebar-create">
                <Button type="button" onClick={onCreateCalendar}>+ Create calendar</Button>
            </div>

            <CalendarList id="my-calendars" title="My calendars:"
                items={calendars.filter((calendar) => calendar.role === 'owner' || calendar.fixed)}
                onToggle={onToggleCalendar} onOpen={onOpenCalendar} />
            <CalendarList
                id="other-calendars"
                title="Other calendars:"
                items={calendars.filter((calendar) =>
                    ['editor', 'viewer'].includes(calendar.role)
                )}
                onToggle={onToggleCalendar}
                onOpen={onOpenCalendar}
                emptyText="No shared calendars"
            />

            <section aria-labelledby="event-categories-title">
                <h2 id="event-categories-title" className="sidebar-heading">Event categories</h2>
                <ul className="sidebar-card sidebar-category-list">
                    {EVENT_CATEGORY_OPTIONS.map((category) => (
                        <li key={category.value}>
                            <label className="sidebar-check"
                                title={isLastShown(category.value) ? 'At least one category is always visible' : undefined}>
                                <input
                                    type="checkbox"
                                    checked={categoryVisibility[category.value] !== false}
                                    disabled={isLastShown(category.value)}
                                    onChange={(event) => onToggleCategory?.(category.value, event.target.checked)}
                                />
                                <EventCategoryIcon category={category.value} />
                                <span>{category.label}</span>
                            </label>
                        </li>
                    ))}
                </ul>
            </section>
        </aside>
    );
}