import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../api/auth';
import Button from '../Button';
import { getMonthWeeks, getWeekdayLabels, isSameDay } from '../../utils/date';
import './Sidebar.css';

const MY_CALENDARS = [
    { id: 'main', name: 'Main', checked: true },
    { id: 'birthdays', name: 'Birthdays' },
    { id: 'holidays', name: 'Holidays' },
    { id: 'university', name: 'University' },
    { id: 'work', name: 'Work' },
];

const OTHER_CALENDARS = [
    { id: 'other-1', name: 'Other 1', checked: true },
    { id: 'other-2', name: 'Other 2', checked: true },
    { id: 'other-3', name: 'Other 3', checked: true },
    { id: 'other-4', name: 'Other 4', checked: true },
];

const WEEKDAYS = getWeekdayLabels('narrow'); 

function MiniCalendar() {
    const today = useMemo(() => new Date(), []);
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

function CalendarList({ id, title, items, onToggle, onDelete, allowToggle = true }) {
    return (
        <section aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="sidebar-heading">{title}</h2>
            <ul className="sidebar-card">
                {items.map((item) => (
                    <li key={item.id}>
                        <label className="sidebar-check">
                            <input type="checkbox" checked={item.checked !== false}
                                onChange={(event) => onToggle?.(item.id, event.target.checked)}
                                disabled={!allowToggle} />
                            {item.name}
                        </label>
                        {onDelete && item.role === 'owner' && item.id !== 'main' && (
                            <button type="button" className="sidebar-calendar-delete"
                                onClick={() => onDelete(item.id)} aria-label={`Delete ${item.name}`}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                    aria-hidden="true">
                                    <path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 10v7M14 10v7" />
                                </svg>
                            </button>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function Sidebar({
    isOpen,
    onClose,
    calendars = MY_CALENDARS,
    onCreateCalendar,
    onToggleCalendar,
    onDeleteCalendar,
}) {
    const [loggingOut, setLoggingOut] = useState(false);
    const [otherCalendars, setOtherCalendars] = useState(OTHER_CALENDARS);
    const [calendarToDelete, setCalendarToDelete] = useState(null);
    const navigate = useNavigate();

    const toggleOtherCalendar = (id, checked) => {
        setOtherCalendars((current) => current.map((calendar) =>
            calendar.id === id ? { ...calendar, checked } : calendar
        ));
    };

    const requestCalendarDelete = (id) => {
        const calendar = calendars.find((item) => item.id === id);
        if (calendar) setCalendarToDelete(calendar);
    };

    const confirmCalendarDelete = () => {
        if (!calendarToDelete) return;
        onDeleteCalendar?.(calendarToDelete.id);
        setCalendarToDelete(null);
    };

    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            await logout();
        } finally {
            navigate('/login', { replace: true });
        }
    };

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

            <CalendarList id="my-calendars" title="My calendars:" items={calendars}
                onToggle={onToggleCalendar} onDelete={requestCalendarDelete} />
            <CalendarList id="other-calendars" title="Other calendars:" items={otherCalendars}
                onToggle={toggleOtherCalendar} />

            <div className="sidebar-footer">
                <Button type="button" loading={loggingOut} loadingText="Logging out..." onClick={handleLogout}>
                    <span className="logout-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
                        </svg>
                    </span>
                    Log out
                </Button>
            </div>

            {calendarToDelete && createPortal(
                <div className="calendar-delete-backdrop" onMouseDown={() => setCalendarToDelete(null)}>
                    <div className="calendar-delete-modal" role="alertdialog" aria-modal="true"
                        aria-labelledby="calendar-delete-title" onMouseDown={(event) => event.stopPropagation()}>
                        <span className="calendar-delete-icon" aria-hidden="true">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 10v7M14 10v7" />
                            </svg>
                        </span>
                        <h2 id="calendar-delete-title">Delete calendar?</h2>
                        <p>
                            Are you sure you want to delete <strong>{calendarToDelete.name}</strong> and all of its events?
                        </p>
                        <div className="calendar-delete-actions">
                            <button type="button" onClick={() => setCalendarToDelete(null)}>Cancel</button>
                            <button type="button" className="calendar-delete-confirm" onClick={confirmCalendarDelete}>
                                Delete
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </aside>
    );
}