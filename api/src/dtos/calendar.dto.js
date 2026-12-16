const { ROLES, TYPES } = require("../modules/calendars/calendar.constants");

// Short form for lists. "member" is the entry of the current user from calendar.members.
const toCalendarDto = (calendar, member) => ({
    id: calendar._id,
    name: calendar.name,
    description: calendar.description,
    color: calendar.color,
    type: calendar.type,
    role: member.role,
    is_hidden: member.is_hidden,
    is_readonly: member.role === ROLES.VIEWER,
    can_be_hidden: !(calendar.type === TYPES.MAIN && member.role === ROLES.OWNER),
    can_be_deleted: calendar.type !== TYPES.MAIN && member.role === ROLES.OWNER,
});

// Full form with the members list. Pending invites and the emails of others are visible to the owner only:
// he is the one who invites by email.
const toCalendarDetailsDto = (calendar, member) => ({
    ...toCalendarDto(calendar, member),
    members: calendar.members
        .filter(item => item.user_id?._id)
        .map(item => ({
            user_id: item.user_id._id,
            first_name: item.user_id.first_name,
            last_name: item.user_id.last_name,
            avatar: item.user_id.avatar ?? null,
            email: member.role === ROLES.OWNER || item === member ? item.user_id.email : null,
            role: item.role,
        })),
    pending_invites: member.role === ROLES.OWNER
        ? calendar.pending_invites.map(({ email, role, created_at }) => ({ email, role, created_at }))
        : [],
});

module.exports = { toCalendarDto, toCalendarDetailsDto };
