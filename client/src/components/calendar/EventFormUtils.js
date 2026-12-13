function addMeetingHour(time, date) {
    if (!time) return { end: '', endDate: date };
    const [hours, minutes] = time.split(':').map(Number);
    const endHours = (hours + 1) % 24;
    let endDate = date;
    if (hours === 23 && date) {
        const nextDay = new Date(`${date}T00:00:00`);
        nextDay.setDate(nextDay.getDate() + 1);
        endDate = `${nextDay.getFullYear()}-${String(nextDay.getMonth() + 1).padStart(2, '0')}-${String(nextDay.getDate()).padStart(2, '0')}`;
    }
    return {
        end: `${String(endHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
        endDate,
    };
}

export function createInitialEventForm(event = null, defaults = {}, calendars = []) {
    const editableCalendars = calendars.filter((calendar) =>
        calendar.checked !== false && calendar.readonly !== true
    );
    // New events go to the main calendar unless another one is chosen.
    const fallbackCalendar = editableCalendars.find((calendar) => calendar.type === 'main')
        ?? editableCalendars[0];
    const initialCategory = event?.category ?? defaults.category ?? 'meeting';
    const initialStart = event?.start ?? defaults.start ?? '';
    const initialDate = event?.date ?? defaults.date ?? '';
    const defaultMeetingEnd = initialCategory === 'meeting' && !(event?.end ?? defaults.end)
        ? addMeetingHour(initialStart, event?.endDate ?? initialDate)
        : null;
    return {
        title: event?.title ?? '',
        description: event?.description ?? '',
        date: initialDate,
        endDate: event?.endDate ?? defaultMeetingEnd?.endDate ?? initialDate,
        start: initialStart,
        end: event?.end ?? defaults.end ?? defaultMeetingEnd?.end ?? '',
        category: initialCategory,
        calendarId: event?.calendarId ?? defaults.calendarId ?? fallbackCalendar?.id ?? '',
        location: event?.location ?? '',
        inviteEmail: event?.inviteEmail ?? '',
        reminderTime: event?.reminderTime ?? defaults.start ?? '',
        reminderText: event?.reminderText ?? '',
        dueDate: event?.dueDate ?? event?.date ?? defaults.date ?? '',
        completed: event?.completed ?? false,
        color: event?.color ?? '',
    };
}
