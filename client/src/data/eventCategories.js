export const EVENT_CATEGORY_OPTIONS = [
    { value: 'arrangement', label: 'Arrangements' },
    { value: 'reminder', label: 'Reminders' },
    { value: 'task', label: 'Tasks' },
];

export const getEventCategory = (event) => event.category ?? 'arrangement';
