const toAttendeeDto = (attendee, person) => ({
    email: attendee.email,
    status: attendee.status,
    user_id: attendee.user_id ?? null,
    name: person ? `${person.first_name} ${person.last_name}` : null,
    avatar: person?.avatar ?? null,
});

const toEventDto = (event, { getPerson = () => null, color, isReadonly, myStatus = null, myInvitedAt = null, shareUrl = null }) => ({
    id: event._id ?? event.id,
    calendar_id: event.calendar_id,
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
    has_own_color: Boolean(event.color),
    location: event.location ?? "",
    reminders: event.reminders ?? [],
    is_all_day: event.category === "reminder" ? Boolean(event.is_all_day) : undefined,
    is_completed: event.category === "task" ? Boolean(event.is_completed) : undefined,
    attendees: (event.attendees ?? []).map(attendee => toAttendeeDto(attendee, getPerson(attendee))),
    my_status: myStatus,
    my_invited_at: myInvitedAt,
    is_readonly: isReadonly,
    is_shared: Boolean(event.share_token),
    share_url: shareUrl,
    source: event.source ?? "user",
});

module.exports = toEventDto;
