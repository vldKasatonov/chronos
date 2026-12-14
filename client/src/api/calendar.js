import { getCurrentUser } from './auth';
import { SAMPLE_EVENTS } from '../data/sampleEvents';
import { getNationalHolidayEvents } from '../data/holidays';
import { EVENT_CATEGORY_OPTIONS } from '../data/eventCategories';

const CALENDARS_KEY = 'chronos_calendars';
const EVENTS_KEY = 'chronos_events';
const VISIBILITY_KEY = 'chronos_calendar_visibility';
const CATEGORY_VISIBILITY_KEY = 'chronos_event_category_visibility';
const INVITATIONS_KEY = 'chronos_calendar_invitations';
const EVENT_INVITATIONS_KEY = 'chronos_event_invitations';
const NOTIFICATIONS_KEY = 'chronos_notifications';
const SAMPLE_HOLIDAY_IDS = new Set(
    SAMPLE_EVENTS.filter((event) => event.calendarId === 'holidays').map((event) => event.id)
);

const read = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const getCategoryVisibilityKey = () => {
    const user = getCurrentUser();
    const identity = user?.id ?? user?.email?.trim().toLowerCase() ?? 'anonymous';
    return `${CATEGORY_VISIBILITY_KEY}_${identity}`;
};

export const getCategoryVisibility = () => {
    const stored = read(getCategoryVisibilityKey(), {});
    return Object.fromEntries(EVENT_CATEGORY_OPTIONS.map(({ value }) => [
        value,
        stored[value] !== false,
    ]));
};

export const setCategoryVisible = (category, visible) => {
    const key = getCategoryVisibilityKey();
    const visibility = read(key, {});
    write(key, { ...visibility, [category]: visible });
};

const addNotification = (notification) => {
    const notifications = read(NOTIFICATIONS_KEY, []);
    const id = `notification-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`;
    write(NOTIFICATIONS_KEY, [{
        id,
        status: 'unread',
        createdAt: new Date().toISOString(),
        ...notification,
    }, ...notifications]);
};

export const getNotifications = () => {
    const email = getCurrentUser()?.email?.trim().toLowerCase();
    if (!email) return [];
    return read(NOTIFICATIONS_KEY, [])
        .filter((notification) => notification.recipientEmail === email)
        .sort((first, second) => (second.createdAt ?? '').localeCompare(first.createdAt ?? ''));
};

export const getUnreadNotificationCount = () =>
    getNotifications().filter((notification) => notification.status === 'unread').length;

export const markNotificationRead = (notificationId) => {
    write(NOTIFICATIONS_KEY, read(NOTIFICATIONS_KEY, []).map((notification) =>
        notification.id === notificationId
            ? { ...notification, status: 'read' }
            : notification
    ));
};

export const markAllNotificationsRead = () => {
    const email = getCurrentUser()?.email?.trim().toLowerCase();
    write(NOTIFICATIONS_KEY, read(NOTIFICATIONS_KEY, []).map((notification) =>
        notification.recipientEmail === email
            ? { ...notification, status: 'read' }
            : notification
    ));
};

export const migrateLocalEmailReferences = (previousEmail, nextEmail) => {
    const previous = previousEmail?.trim().toLowerCase();
    const next = nextEmail?.trim().toLowerCase();
    if (!previous || !next || previous === next) return;

    write(CALENDARS_KEY, read(CALENDARS_KEY, []).map((calendar) => ({
        ...calendar,
        coauthors: (calendar.coauthors ?? []).map((member) =>
            member.email?.trim().toLowerCase() === previous
                ? { ...member, email: next }
                : member
        ),
    })));
    write(INVITATIONS_KEY, read(INVITATIONS_KEY, []).map((invitation) => ({
        ...invitation,
        ...(invitation.email?.trim().toLowerCase() === previous ? { email: next } : {}),
        ...(invitation.senderEmail?.trim().toLowerCase() === previous ? { senderEmail: next } : {}),
    })));
    write(EVENT_INVITATIONS_KEY, read(EVENT_INVITATIONS_KEY, []).map((invitation) => ({
        ...invitation,
        ...(invitation.email?.trim().toLowerCase() === previous ? { email: next } : {}),
        ...(invitation.senderEmail?.trim().toLowerCase() === previous ? { senderEmail: next } : {}),
    })));
    write(NOTIFICATIONS_KEY, read(NOTIFICATIONS_KEY, []).map((notification) => ({
        ...notification,
        ...(notification.recipientEmail?.trim().toLowerCase() === previous ? { recipientEmail: next } : {}),
        ...(notification.senderEmail?.trim().toLowerCase() === previous ? { senderEmail: next } : {}),
    })));
};

export const getCalendarRole = (calendar) => {
    if (!calendar) return 'viewer';
    if (calendar.fixed || calendar.owner) {
        const user = getCurrentUser();
        if (calendar.owner === user?.id || calendar.type === 'main') return 'owner';
    }
    return calendar.role === 'owner' ? 'owner'
        : calendar.role === 'editor' ? 'editor'
        : calendar.role === 'viewer' ? 'viewer'
        : 'viewer';
};

export const getCalendarInvitations = (calendarId) =>
    read(INVITATIONS_KEY, []).filter((invitation) =>
        !calendarId || invitation.calendarId === calendarId
    );

export const inviteCalendarMember = (calendarId, email, role = 'viewer') => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) return null;
    const invitations = read(INVITATIONS_KEY, []);
    const existing = invitations.find((invitation) =>
        invitation.calendarId === calendarId && invitation.email === normalizedEmail
    );
    if (existing) {
        const updated = invitations.map((invitation) => invitation === existing
            ? { ...invitation, role }
            : invitation);
        write(INVITATIONS_KEY, updated);
        return updated.find((invitation) => invitation.id === existing.id) ?? null;
    }
    const invitation = {
        id: `calendar-invite-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
        calendarId,
        email: normalizedEmail,
        role,
        status: 'pending',
        createdAt: new Date().toISOString(),
        senderName: getCurrentUser()?.fullName ?? getCurrentUser()?.login ?? 'User',
        senderEmail: getCurrentUser()?.email?.trim().toLowerCase() ?? '',
        calendarName: read(CALENDARS_KEY, []).find((calendar) => calendar.id === calendarId)?.name ?? 'Calendar',
    };
    write(INVITATIONS_KEY, [...invitations, invitation]);
    addNotification({
        type: 'calendar',
        invitationId: invitation.id,
        recipientEmail: normalizedEmail,
        senderName: invitation.senderName,
        title: `Calendar invitation: ${invitation.calendarName}`,
        message: `${invitation.senderName} invited you to collaborate as ${role}.`,
    });
    return invitation;
};

export const updateCalendarMemberRole = (calendarId, email, role) => {
    const normalizedEmail = email.trim().toLowerCase();
    const calendars = read(CALENDARS_KEY, []);
    write(CALENDARS_KEY, calendars.map((calendar) => {
        if (calendar.id !== calendarId) return calendar;
        return {
            ...calendar,
            coauthors: (calendar.coauthors ?? []).map((member) =>
                member.email === normalizedEmail ? { ...member, role } : member
            ),
        };
    }));
    write(INVITATIONS_KEY, read(INVITATIONS_KEY, []).map((invitation) =>
        invitation.calendarId === calendarId && invitation.email === normalizedEmail
            ? { ...invitation, role }
            : invitation
    ));
};

export const removeCalendarMember = (calendarId, email) => {
    const normalizedEmail = email.trim().toLowerCase();
    const calendars = read(CALENDARS_KEY, []);
    write(CALENDARS_KEY, calendars.map((calendar) =>
        calendar.id === calendarId
            ? { ...calendar, coauthors: (calendar.coauthors ?? []).filter((member) => member.email !== normalizedEmail) }
            : calendar
    ));
    write(INVITATIONS_KEY, read(INVITATIONS_KEY, []).filter((invitation) =>
        !(invitation.calendarId === calendarId && invitation.email === normalizedEmail)
    ));
};

export const leaveSharedCalendar = (calendarId) => {
    const user = getCurrentUser();
    const email = user?.email?.trim().toLowerCase();
    if (!email) return false;
    const calendars = read(CALENDARS_KEY, []);
    write(CALENDARS_KEY, calendars.map((calendar) =>
        calendar.id === calendarId
            ? {
                ...calendar,
                members: (calendar.members ?? []).filter((member) => member !== user.id),
                coauthors: (calendar.coauthors ?? []).filter((member) => member.email !== email),
            }
            : calendar
    ));
    write(INVITATIONS_KEY, read(INVITATIONS_KEY, []).filter((invitation) =>
        !(invitation.calendarId === calendarId && invitation.email === email)
    ));
    return true;
};

export const acceptCalendarInvitation = (invitationId) => {
    const user = getCurrentUser();
    const invitation = read(INVITATIONS_KEY, []).find((item) => item.id === invitationId);
    if (!invitation || !user) return null;
    const normalizedEmail = user.email?.trim().toLowerCase();
    if (invitation.email !== normalizedEmail) return null;
    const calendars = read(CALENDARS_KEY, []);
    write(CALENDARS_KEY, calendars.map((calendar) => {
        if (calendar.id !== invitation.calendarId) return calendar;
        const coauthors = (calendar.coauthors ?? []).filter((member) => member.email !== normalizedEmail);
        return {
            ...calendar,
            members: [...new Set([...(calendar.members ?? []), user.id])],
            coauthors: [...coauthors, { email: normalizedEmail, role: invitation.role }],
        };
    }));
    write(INVITATIONS_KEY, read(INVITATIONS_KEY, []).map((item) =>
        item.id === invitationId ? { ...item, status: 'accepted' } : item
    ));
    write(NOTIFICATIONS_KEY, read(NOTIFICATIONS_KEY, []).map((notification) =>
        notification.invitationId === invitationId
            ? { ...notification, status: 'read', responseStatus: 'accepted' }
            : notification
    ));
    return read(CALENDARS_KEY, []).find((calendar) => calendar.id === invitation.calendarId) ?? null;
};

export const declineCalendarInvitation = (invitationId) => {
    write(INVITATIONS_KEY, read(INVITATIONS_KEY, []).map((item) =>
        item.id === invitationId ? { ...item, status: 'declined' } : item
    ));
    write(NOTIFICATIONS_KEY, read(NOTIFICATIONS_KEY, []).map((notification) =>
        notification.invitationId === invitationId
            ? { ...notification, status: 'read', responseStatus: 'declined' }
            : notification
    ));
};

export const getPendingCalendarInvitations = () => {
    const email = getCurrentUser()?.email?.trim().toLowerCase();
    if (!email) return [];
    return read(INVITATIONS_KEY, []).filter((invitation) =>
        invitation.email === email && invitation.status === 'pending'
    );
};

export const createEventInvitations = (eventId, rawEmails) => {
    const emails = [...new Set(rawEmails
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter((email) => /^\S+@\S+\.\S+$/.test(email)))];
    const invitations = read(EVENT_INVITATIONS_KEY, []);
    const updated = invitations.filter((invitation) => invitation.eventId !== eventId);
    const event = getEvents().find((item) => item.id === eventId);
    const sender = getCurrentUser();
    write(EVENT_INVITATIONS_KEY, [
        ...updated,
        ...emails.map((email) => ({
            id: `event-invite-${globalThis.crypto?.randomUUID?.() ?? `${eventId}-${email}`}`,
            eventId,
            email,
            status: 'pending',
            createdAt: new Date().toISOString(),
            senderName: sender?.fullName || sender?.login || 'User',
            senderEmail: sender?.email?.trim().toLowerCase() || '',
            eventTitle: event?.title ?? 'Event',
            eventDate: event?.date ?? '',
            calendarId: event?.calendarId ?? 'main',
        })),
    ]);
    emails.forEach((email) => {
        const invitation = read(EVENT_INVITATIONS_KEY, []).find((item) =>
            item.eventId === eventId && item.email === email
        );
        if (invitation) {
            addNotification({
                type: 'event',
                invitationId: invitation.id,
                recipientEmail: email,
                senderName: invitation.senderName,
                title: `Event invitation: ${invitation.eventTitle}`,
                message: `${invitation.senderName} invited you to this event.`,
            });
        }
    });
    return emails;
};

export const getEventInvitations = (eventId) =>
    read(EVENT_INVITATIONS_KEY, []).filter((invitation) =>
        !eventId || invitation.eventId === eventId
    );

export const respondToEventInvitation = (invitationId, status) => {
    if (!['accepted', 'declined'].includes(status)) return null;
    write(EVENT_INVITATIONS_KEY, read(EVENT_INVITATIONS_KEY, []).map((invitation) =>
        invitation.id === invitationId ? { ...invitation, status } : invitation
    ));
    write(NOTIFICATIONS_KEY, read(NOTIFICATIONS_KEY, []).map((notification) =>
        notification.invitationId === invitationId
            ? { ...notification, status: 'read', responseStatus: status }
            : notification
    ));
    return read(EVENT_INVITATIONS_KEY, []).find((invitation) => invitation.id === invitationId) ?? null;
};

const createCalendarId = (calendars) => {
    let id;
    do {
        const uniquePart = globalThis.crypto?.randomUUID?.()
            ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        id = `calendar-${uniquePart}`;
    } while (calendars.some((calendar) => calendar.id === id));
    return id;
};

export const getCalendars = () => {
    const currentUser = getCurrentUser();
    const owner = currentUser?.id ?? 'anonymous';
    const email = currentUser?.email?.trim().toLowerCase();
    const storedById = new Map();
    read(CALENDARS_KEY, []).forEach((calendar) => {
        const isAccessible = calendar.owner === owner ||
            calendar.members?.includes(owner) ||
            calendar.coauthors?.some((coauthor) => coauthor.email === email);
        if (isAccessible && !storedById.has(calendar.id)) {
            storedById.set(calendar.id, calendar);
        }
    });
    const stored = [...storedById.values()];
    const region = currentUser?.region ?? 'UA';
    const visibility = read(VISIBILITY_KEY, {});
    if (visibility.main === undefined) visibility.main = true;
    if (visibility.holidays === undefined) visibility.holidays = true;

    return [
        {
            id: 'main',
            name: 'Main',
            description: 'Default calendar',
            color: 'blue',
            role: 'owner',
            type: 'main',
            checked: true,
            fixed: true,
            owner,
        },
        {
            id: 'holidays',
            name: 'National holidays',
            description: `National holidays for ${region}`,
            color: 'red',
            role: 'subscriber',
            type: 'holidays',
            checked: visibility.holidays !== false,
            fixed: true,
            readonly: true,
            region,
            owner: 'system',
        },
        ...stored.map((calendar) => {
            if (calendar.owner === owner) return {
                ...calendar,
                role: 'owner',
                checked: calendar.checked !== false,
            };
            const member = calendar.coauthors?.find((coauthor) =>
                coauthor.email === email
            );
            const role = member?.role === 'editor'
                ? 'editor'
                : member?.role === 'viewer'
                    ? 'viewer'
                    : 'viewer';
            return {
                ...calendar,
                role,
                checked: calendar.checked !== false,
            };
        }),
    ];
};

export const createCalendar = ({ name, description = '', color = 'blue', coauthorEmails = [] }) => {
    const owner = getCurrentUser()?.id ?? 'anonymous';
    const calendars = read(CALENDARS_KEY, []);
    const calendar = {
        id: createCalendarId(calendars),
        name: name.trim(),
        description: description.trim(),
        color,
        role: 'owner',
        type: 'custom',
        checked: true,
        owner,
        members: [owner],
        coauthors: coauthorEmails.map((email) => ({ email, role: 'viewer' })),
    };
    write(CALENDARS_KEY, [...calendars, calendar]);
    return calendar;
};

export const updateCalendar = (id, updates) => {
    const calendars = read(CALENDARS_KEY, []);
    const updated = calendars.map((calendar) =>
        calendar.id === id
            ? {
                ...calendar,
                name: updates.name?.trim() || calendar.name,
                description: updates.description?.trim() ?? calendar.description,
                color: updates.color ?? calendar.color,
                coauthors: updates.coauthors
                    ? updates.coauthors.map((member) => ({
                        email: member.email,
                        role: member.role ?? 'viewer',
                    }))
                    : updates.coauthorEmails
                        ? updates.coauthorEmails.map((email) => ({ email, role: 'viewer' }))
                        : calendar.coauthors,
            }
            : calendar
    );
    write(CALENDARS_KEY, updated);
    return updated.find((calendar) => calendar.id === id) ?? null;
};

export const setCalendarVisible = (id, checked) => {
    if (id === 'main') return;
    const visibility = read(VISIBILITY_KEY, {});
    write(VISIBILITY_KEY, { ...visibility, [id]: checked });
    const calendars = read(CALENDARS_KEY, []);
    write(CALENDARS_KEY, calendars.map((calendar) =>
        calendar.id === id ? { ...calendar, checked } : calendar
    ));
};

export const deleteCalendar = (id) => {
    if (id === 'main' || id === 'holidays') return false;
    write(CALENDARS_KEY, read(CALENDARS_KEY, []).filter((calendar) => calendar.id !== id));
    write(EVENTS_KEY, read(EVENTS_KEY, getBaseEvents()).filter((event) => event.calendarId !== id));
    return true;
};

const getBaseEvents = () => SAMPLE_EVENTS.filter((event) => event.calendarId !== 'holidays');

export const getEvents = () => {
    const user = getCurrentUser();
    const region = user?.region ?? 'UA';
    const stored = read(EVENTS_KEY, null);
    const regularEvents = stored
        ? stored.filter((event) =>
            event.calendarId !== 'holidays' && !SAMPLE_HOLIDAY_IDS.has(event.id)
        )
        : getBaseEvents();
    const holidayEvents = getNationalHolidayEvents(region);
    return [...regularEvents, ...holidayEvents];
};

export const getSharedProfileData = (otherUser) => {
    const currentUser = getCurrentUser();
    if (!currentUser || !otherUser || otherUser.id === currentUser.id) {
        return { calendars: [], events: [] };
    }

    const currentEmail = currentUser.email?.trim().toLowerCase();
    const otherEmail = otherUser.email?.trim().toLowerCase();
    const canAccess = (calendar, user, email) =>
        calendar.owner === user.id ||
        calendar.members?.includes(user.id) ||
        calendar.coauthors?.some((member) => member.email?.trim().toLowerCase() === email);
    const sharedCalendars = read(CALENDARS_KEY, []).filter((calendar) =>
        calendar.id !== 'main' &&
        calendar.id !== 'holidays' &&
        canAccess(calendar, currentUser, currentEmail) &&
        canAccess(calendar, otherUser, otherEmail)
    );
    const sharedCalendarIds = new Set(sharedCalendars.map((calendar) => calendar.id));
    const calendarNames = new Map(sharedCalendars.map((calendar) => [calendar.id, calendar.name]));
    const invitations = read(EVENT_INVITATIONS_KEY, []);
    const sharedEvents = getEvents().filter((event) => {
        if (event.readonly || event.calendarId === 'holidays') return false;
        if (sharedCalendarIds.has(event.calendarId)) return true;

        const participants = new Set();
        invitations
            .filter((invitation) => invitation.eventId === event.id)
            .forEach((invitation) => {
                const senderEmail = invitation.senderEmail?.trim().toLowerCase()
                    ?? (event.owner === currentUser.id ? currentEmail
                        : event.owner === otherUser.id ? otherEmail : '');
                if (senderEmail) participants.add(senderEmail);
                if (invitation.status === 'accepted' && invitation.email) {
                    participants.add(invitation.email.trim().toLowerCase());
                }
            });
        return currentEmail && otherEmail &&
            participants.has(currentEmail) && participants.has(otherEmail);
    }).map((event) => ({
        id: event.id,
        title: event.title,
        date: event.date,
        start: event.start ?? '',
        end: event.end ?? '',
        category: event.category ?? 'meeting',
        calendarName: calendarNames.get(event.calendarId) ?? 'Invited event',
    }));

    sharedEvents.sort((first, second) =>
        first.date.localeCompare(second.date) || first.start.localeCompare(second.start)
    );

    return {
        calendars: sharedCalendars.map((calendar) => ({
            id: calendar.id,
            name: calendar.name,
            description: calendar.description ?? '',
            color: calendar.color ?? 'blue',
        })),
        events: [...new Map(sharedEvents.map((event) => [event.id, event])).values()],
    };
};

export const saveEvent = (event) => {
    if (event.calendarId === 'holidays') return event;
    const events = read(EVENTS_KEY, getBaseEvents());
    const saved = {
        id: event.id ?? `event-${Date.now()}`,
        ...event,
        owner: getCurrentUser()?.id ?? 'anonymous',
    };
    write(EVENTS_KEY, event.id
        ? events.map((item) => item.id === event.id ? saved : item)
        : [...events, saved]
    );
    if (saved.category === 'meeting' && saved.inviteEmail) {
        createEventInvitations(saved.id, saved.inviteEmail);
    }
    return saved;
};

export const deleteEvent = (id) => {
    const events = read(EVENTS_KEY, getBaseEvents());
    if (events.some((event) => event.id === id && event.calendarId === 'holidays')) return false;
    write(EVENTS_KEY, events.filter((event) => event.id !== id));
    return true;
};
