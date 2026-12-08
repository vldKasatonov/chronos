export const EVENT_CATEGORY_OPTIONS = [
    { value: 'meeting', label: 'Meetings' },
    { value: 'reminder', label: 'Reminders' },
    { value: 'task', label: 'Tasks' },
];

export const getEventCategory = (event) => event.category ?? 'meeting';
