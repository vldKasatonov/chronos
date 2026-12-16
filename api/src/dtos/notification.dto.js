const toNotificationDto = notification => ({
    id: notification._id,
    type: notification.type,
    calendar_id: notification.calendar_id,
    calendar_name: notification.calendar_name,
    role: notification.role,
    is_read: notification.is_read,
    created_at: notification.created_at,
    sender: notification.sender_id
        ? {
            first_name: notification.sender_id.first_name,
            last_name: notification.sender_id.last_name,
            avatar: notification.sender_id.avatar ?? null,
        }
        : null,
    event: notification.event_id
        ? {
            id: notification.event_id._id,
            calendar_id: notification.calendar_id,
            title: notification.event_id.title,
            category: notification.event_id.category,
            start_at: notification.event_id.start_at,
            end_at: notification.event_id.end_at,
            is_all_day: notification.event_id.is_all_day,
        }
        : null,
    previous_time: notification.previous_time
        ? {
            start_at: notification.previous_time.start_at,
            end_at: notification.previous_time.end_at,
            is_all_day: notification.previous_time.is_all_day,
        }
        : null,
});

module.exports = { toNotificationDto };
