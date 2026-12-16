// getPerson finds the account of an attendee; people without one are known only by the email.
const toAttendeeDto = (attendee, person) => ({
    email: attendee.email,
    status: attendee.status,
    user_id: attendee.user_id ?? null,
    name: person ? `${person.first_name} ${person.last_name}` : null,
    avatar: person?.avatar ?? null,
});

// Single output shape for stored events and for virtual holiday events.
const toEventDto = (event, { getPerson = () => null, color, isReadonly, myStatus = null, shareUrl = null }) => ({
    id: event._id ?? event.id,
    calendar_id: event.calendar_id,
    // creator_id is an object only when the creator was populated.
    creator: event.creator_id?.first_name
        ? {
            id: event.creator_id._id,
            name: `${event.creator_id.first_name} ${event.creator_id.last_name}`,
            avatar: event.creator_id.avatar ?? null,
        }
        : null,
    title: event.title,
    description: event.description ?? "",
    category: event.category,
    start_at: event.start_at.toISOString(),
    end_at: event.end_at.toISOString(),
    color,
    // false = color is the one of the calendar and follows its changes.
    has_own_color: Boolean(event.color),
    location: event.location ?? "",
    reminders: event.reminders ?? [],
    is_all_day: event.category === "reminder" ? Boolean(event.is_all_day) : undefined,
    is_completed: event.category === "task" ? Boolean(event.is_completed) : undefined,
    attendees: (event.attendees ?? []).map(attendee => toAttendeeDto(attendee, getPerson(attendee))),
    my_status: myStatus,
    is_readonly: isReadonly,
    // The link is visible only to the people who may manage the event.
    is_shared: Boolean(event.share_token),
    share_url: shareUrl,
    source: event.source ?? "user",
});

module.exports = toEventDto;
