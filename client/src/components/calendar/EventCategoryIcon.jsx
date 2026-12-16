export default function EventCategoryIcon({ category, completed = false }) {
    if (category === 'arrangement') {
        return (
            <svg className="event-category-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="6" cy="5" r="2.25" />
                <path d="M1.75 13.25c0-2.6 1.8-4 4.25-4s4.25 1.4 4.25 4" />
                <path d="M10.5 2.9a2.25 2.25 0 0 1 0 4.2M12.25 9.6c1.3.6 2 1.9 2 3.65" />
            </svg>
        );
    }

    if (category === 'reminder') {
        return (
            <svg className="event-category-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="5.75" />
                <path d="M8 4.75V8l2.25 1.5M5.5 1.75h5" />
            </svg>
        );
    }

    if (category === 'task') {
        return (
            <svg className="event-category-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="2.25" y="2.25" width="11.5" height="11.5" rx="2.5" />
                {completed && <path d="m4.75 8 2.1 2.1 4.4-4.45" />}
            </svg>
        );
    }

    return null;
}
