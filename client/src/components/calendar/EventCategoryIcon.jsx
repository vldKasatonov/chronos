export default function EventCategoryIcon({ category, completed = false }) {
    if (category === 'meeting') {
        return (
            <svg className="event-category-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="2" />
                <path d="M5 2v3M11 2v3M2.5 6.5h11" />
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
