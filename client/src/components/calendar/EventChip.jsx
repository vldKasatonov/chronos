import { EVENT_COLORS } from '../../utils/eventColors';
import { formatShortPeriod, isOverdue } from '../../utils/eventPeriod';
import EventCategoryIcon from './EventCategoryIcon';
import './EventChip.css';

export default function EventChip({ event, onClick }) {
    const colors = EVENT_COLORS[event.color] ?? EVENT_COLORS.blue;
    const overdue = isOverdue(event);
    const label = [
        overdue && 'Overdue',
        formatShortPeriod(event),
        event.title,
        event.description,
    ].filter(Boolean).join(' - ');

    return (
        <span
            className={`event-chip event-chip-${event.category} ${event.completed ? 'is-completed' : ''} ${overdue ? 'is-overdue' : ''}`}
            style={{ '--event-bg': colors.bg, '--event-fg': colors.fg }}
            aria-label={label}
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            onClick={onClick ? (e) => {
                e.stopPropagation();
                onClick(event);
            } : undefined}
            onKeyDown={onClick ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    onClick(event);
                }
            } : undefined}
        >
            {overdue && <span className="event-chip-overdue" role="img" aria-label="Overdue">!</span>}
            <EventCategoryIcon category={event.category} completed={event.completed} />
            {event.title}
        </span>
    );
}
