import { useState } from 'react';
import { createPortal } from 'react-dom';
import { getPublicUserProfile } from '../../api/auth';
import Button from '../Button';
import EventCategoryIcon from '../calendar/EventCategoryIcon';
import { EVENT_CATEGORY_OPTIONS } from '../../data/eventCategories';
import { getMonthWeeks, getWeekdayLabels, isSameDay } from '../../utils/date';
import './Sidebar.css';

const MY_CALENDARS = [
    { id: 'main', name: 'Main', checked: true, fixed: true },
];

const WEEKDAYS = getWeekdayLabels('narrow');

function MiniCalendar() {
    const [today] = useState(() => new Date());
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

function CalendarList({
    id,
    title,
    items,
    onToggle,
    onDelete,
    onEdit,
    onLeave,
    onOpenProfile,
    emptyText,
}) {
    return (
        <section aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`} className="sidebar-heading">{title}</h2>
            <ul className="sidebar-card">
                {items.length === 0 && emptyText && (
                    <li className="sidebar-calendar-empty">{emptyText}</li>
                )}
                {items.map((item) => {
                    const owner = item.role !== 'owner' && item.owner
                        ? getPublicUserProfile(item.owner)
                        : null;
                    return (
                    <li key={item.id}>
                        <label className="sidebar-check" title={item.fixed
                            ? (item.id === 'main' ? 'Main calendar: always visible' : 'Read-only national holidays')
                            : item.description}>
                            <input type="checkbox" checked={item.checked !== false}
                                onChange={(event) => onToggle?.(item.id, event.target.checked)}
                                disabled={item.id === 'main'} />
                            <span className="sidebar-calendar-dot"
                                style={{ background: item.color === 'red' ? '#F3000E' : item.color === 'green' ? '#83B366' : item.color === 'purple' ? '#D3A4EA' : '#3A6FD8' }} />
                            <span className="sidebar-check-name">{item.name}</span>
                        </label>
                        {item.fixed && (
                            <span className="sidebar-calendar-status">
                                {item.id === 'main' ? 'Main calendar' : 'Read-only'}
                            </span>
                        )}
                        {!item.fixed && item.type === 'custom' && (
                            <span className="sidebar-calendar-status">
                                {item.role === 'owner'
                                    ? 'Owner'
                                    : item.role === 'editor'
                                        ? 'Editor'
                                        : 'Viewer'}
                            </span>
                        )}
                        {owner && onOpenProfile && (
                            <button type="button" className="sidebar-calendar-owner"
                                onClick={() => onOpenProfile(owner.login)}
                                aria-label={`View ${owner.fullName || owner.login}'s profile`}
                                title={`View ${owner.fullName || owner.login}'s profile`}>
                                {owner.avatar
                                    ? <img src={owner.avatar} alt="" />
                                    : (owner.fullName || owner.login).trim().charAt(0).toUpperCase()}
                            </button>
                        )}
                        {onEdit && item.type === 'custom' && item.role === 'owner' && (
                            <button type="button" className="sidebar-calendar-edit"
                                onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`}>
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                    aria-hidden="true">
                                    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                </svg>
                            </button>
                        )}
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
                        {onLeave && item.type === 'custom' && item.role !== 'owner' && (
                            <button type="button" className="sidebar-calendar-leave"
                                onClick={() => onLeave(item)} aria-label={`Leave ${item.name}`}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                    aria-hidden="true">
                                    <path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
                                </svg>
                            </button>
                        )}
                    </li>
                    );
                })}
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
    onEditCalendar,
    onLeaveCalendar,
    onOpenProfile,
    categoryVisibility = {},
    onToggleCategory,
}) {
    const [calendarToDelete, setCalendarToDelete] = useState(null);
    const [calendarToLeave, setCalendarToLeave] = useState(null);

    const requestCalendarDelete = (id) => {
        const calendar = calendars.find((item) => item.id === id);
        if (calendar) setCalendarToDelete(calendar);
    };

    const confirmCalendarDelete = () => {
        if (!calendarToDelete) return;
        onDeleteCalendar?.(calendarToDelete.id);
        setCalendarToDelete(null);
    };

    const confirmCalendarLeave = () => {
        if (!calendarToLeave) return;
        onLeaveCalendar?.(calendarToLeave.id);
        setCalendarToLeave(null);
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

            <CalendarList id="my-calendars" title="My calendars:"
                items={calendars.filter((calendar) => calendar.role === 'owner' || calendar.fixed)}
                onToggle={onToggleCalendar} onDelete={requestCalendarDelete} onEdit={onEditCalendar} />
            <CalendarList
                id="other-calendars"
                title="Other calendars:"
                items={calendars.filter((calendar) =>
                    ['editor', 'viewer'].includes(calendar.role)
                )}
                onToggle={onToggleCalendar}
                onLeave={(calendar) => setCalendarToLeave(calendar)}
                onOpenProfile={onOpenProfile}
                emptyText="No shared calendars"
            />

            <section aria-labelledby="event-categories-title">
                <h2 id="event-categories-title" className="sidebar-heading">Event categories</h2>
                <ul className="sidebar-card sidebar-category-list">
                    {EVENT_CATEGORY_OPTIONS.map((category) => (
                        <li key={category.value}>
                            <label className="sidebar-check">
                                <input
                                    type="checkbox"
                                    checked={categoryVisibility[category.value] !== false}
                                    onChange={(event) => onToggleCategory?.(category.value, event.target.checked)}
                                />
                                <EventCategoryIcon category={category.value} />
                                <span>{category.label}</span>
                            </label>
                        </li>
                    ))}
                </ul>
            </section>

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
            {calendarToLeave && createPortal(
                <div className="calendar-delete-backdrop" onMouseDown={() => setCalendarToLeave(null)}>
                    <div className="calendar-delete-modal" role="alertdialog" aria-modal="true"
                        aria-labelledby="calendar-leave-title" onMouseDown={(event) => event.stopPropagation()}>
                        <span className="calendar-delete-icon" aria-hidden="true">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
                            </svg>
                        </span>
                        <h2 id="calendar-leave-title">Leave calendar?</h2>
                        <p>
                            This calendar will be removed from your account. It will remain available to its owner and other members.
                        </p>
                        <div className="calendar-delete-actions">
                            <button type="button" onClick={() => setCalendarToLeave(null)}>Cancel</button>
                            <button type="button" className="calendar-delete-confirm" onClick={confirmCalendarLeave}>Leave</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </aside>
    );
}