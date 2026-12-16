import http from './axiosInstance';
import { INVITATIONS_CHANGED } from './invitations';
import { eventFromApi } from './mappers';

const notificationFromApi = (notification) => ({
    id: String(notification.id),
    calendarName: notification.calendar_name,
    role: notification.role,
    event: notification.event ? eventFromApi(notification.event) : null,
    previousEvent: notification.event && notification.previous_time
        ? eventFromApi({ ...notification.event, ...notification.previous_time })
        : null,
    isRead: notification.is_read === true,
    createdAt: new Date(notification.created_at),
    senderName: notification.sender
        ? [notification.sender.first_name, notification.sender.last_name].filter(Boolean).join(' ')
        : null,
    senderAvatar: notification.sender?.avatar ?? null,
});

export async function fetchNotifications({ silent = false } = {}) {
    const { data } = await http.get('/notifications', { silent });
    return (Array.isArray(data) ? data : []).map(notificationFromApi);
}

export const countUnread = (notifications) =>
    notifications.filter((notification) => !notification.isRead).length;

export async function markNotificationsRead(ids) {
    await http.patch('/notifications/read', { ids }, { silent: true });
    window.dispatchEvent(new Event(INVITATIONS_CHANGED));
}
