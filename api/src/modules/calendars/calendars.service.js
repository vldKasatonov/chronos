const { isValidObjectId } = require("mongoose");
const createHttpError = require("http-errors");
const Calendar = require("./calendar.model");
const Event = require("../events/event.model");
const UserModel = require("../users/user.model");
const mailService = require("../mail/mail.service");
const holidaysService = require("../holidays/holidays.service");
const notificationsService = require("../notifications/notifications.service");
const { toCalendarDto, toCalendarDetailsDto } = require("../../dtos/calendar.dto");
const { ROLES, ROLE_LEVEL, TYPES, HOLIDAYS_CALENDAR_ID, HOLIDAYS_COLOR } = require("./calendar.constants");
const { createLogger } = require("../../utils/logger");
const { maskEmail } = require("../../utils/string");

const logger = createLogger("calendars");

const MAX_MEMBERS = 50;
const MEMBER_FIELDS = "first_name last_name email avatar";

class CalendarsService {
    async createMainCalendar(userId, userFullName) {
        if (!isValidObjectId(userId)) {
            throw new Error("Invalid user id.");
        }
        if (!userFullName) {
            throw new Error("Invalid user full name.");
        }

        const existingCalendar = await this.#findMainCalendar(userId);
        if (existingCalendar) {
            return existingCalendar;
        }

        try {
            return await Calendar.create({
                name: `${userFullName}'s Calendar`,
                type: TYPES.MAIN,
                description: `The main calendar of ${userFullName}`,
                members: [{user_id: userId, role: ROLES.OWNER }]
            });
        } catch (err) {
            logger.error({ err, userId }, "failed to create main calendar");
            throw new Error("Failed to create main calendar");
        }
    }

    async list(userId) {
        const user = await this.#getUser(userId);
        await this.createMainCalendar(userId, `${user.first_name} ${user.last_name}`);

        const calendars = await Calendar.find({ "members.user_id": userId }).sort({ type: 1, _id: 1 });
        const items = calendars.map(calendar => toCalendarDto(calendar, this.findMember(calendar, userId)));

        return [...items, this.#holidaysCalendarDto(user)];
    }

    async create(userId, { name, description, color }) {
        const calendar = await Calendar.create({
            name,
            description,
            color,
            type: TYPES.REGULAR,
            members: [{ user_id: userId, role: ROLES.OWNER }],
        });
        logger.info({ userId, calendarId: calendar.id }, "calendar created");

        return toCalendarDto(calendar, this.findMember(calendar, userId));
    }

    async getById(userId, calendarId) {
        if (calendarId === HOLIDAYS_CALENDAR_ID) {
            return this.#holidaysCalendarDto(await this.#getUser(userId));
        }
        const { calendar, member } = await this.getAccess(calendarId, userId, { populate: true });
        return toCalendarDetailsDto(calendar, member);
    }

    async update(userId, calendarId, updates) {
        if (calendarId === HOLIDAYS_CALENDAR_ID) {
            if (Object.keys(updates).some(field => field !== "color")) {
                throw createHttpError.BadRequest("Only the color of the holidays calendar can be changed");
            }
            const user = await this.#getUser(userId);
            user.holidays_color = updates.color;
            await user.save();
            logger.info({ userId }, "color of the holidays calendar updated");
            return this.#holidaysCalendarDto(user);
        }

        const { calendar, member } = await this.getAccess(calendarId, userId);
        this.#requireRole(member, ROLES.OWNER);

        calendar.set(updates);
        await calendar.save();
        logger.info({ userId, calendarId, fields: Object.keys(updates) }, "calendar updated");

        return toCalendarDto(calendar, member);
    }

    async remove(userId, calendarId) {
        const { calendar, member } = await this.getAccess(calendarId, userId);
        this.#requireRole(member, ROLES.OWNER);
        if (calendar.type === TYPES.MAIN) {
            throw createHttpError.Forbidden("The main calendar cannot be deleted");
        }

        const { deletedCount } = await Event.deleteMany({ calendar_id: calendar._id });
        await calendar.deleteOne();
        await notificationsService.removeByCalendar(calendar._id);
        logger.info({ userId, calendarId, deletedEvents: deletedCount }, "calendar deleted");
    }

    async setVisibility(userId, calendarId, isHidden) {
        if (calendarId === HOLIDAYS_CALENDAR_ID) {
            const user = await this.#getUser(userId);
            user.is_holidays_hidden = isHidden;
            await user.save();
            return this.#holidaysCalendarDto(user);
        }

        const { calendar, member } = await this.getAccess(calendarId, userId);
        if (isHidden && calendar.type === TYPES.MAIN && member.role === ROLES.OWNER) {
            throw createHttpError.Forbidden("The main calendar cannot be hidden");
        }

        member.is_hidden = isHidden;
        await calendar.save();

        return toCalendarDto(calendar, member);
    }

    async addMember(userId, calendarId, { email, role }) {
        const { calendar, member } = await this.getAccess(calendarId, userId);
        this.#requireRole(member, ROLES.OWNER);

        const inviter = await this.#getUser(userId);
        if (inviter.email === email) {
            throw createHttpError.BadRequest("You are already the owner of this calendar");
        }
        if (calendar.members.length + calendar.pending_invites.length >= MAX_MEMBERS) {
            throw createHttpError.Conflict("Too many members in the calendar");
        }

        const invited = await UserModel.findOne({ email, is_verified: true }).select("_id");
        if (invited) {
            if (calendar.members.some(item => item.user_id.equals(invited._id))) {
                throw createHttpError.Conflict("The user is already a member of this calendar");
            }
            const { modifiedCount } = await Calendar.updateOne(
                { _id: calendar._id, "members.user_id": { $ne: invited._id } },
                { $push: { members: { user_id: invited._id, role } } },
            );
            if (!modifiedCount) throw createHttpError.Conflict("The user is already a member of this calendar");
        } else {
            if (calendar.pending_invites.some(item => item.email === email)) {
                throw createHttpError.Conflict("An invitation for this email has already been sent");
            }
            await Calendar.updateOne(
                { _id: calendar._id, "pending_invites.email": { $ne: email } },
                { $push: { pending_invites: { email, role, invited_by: userId } } },
            );
        }
        logger.info({ userId, calendarId, role, registered: Boolean(invited), invitee: maskEmail(email) }, "calendar shared");

        try {
            await mailService.sendCalendarInvite(email, {
                calendarName: calendar.name,
                inviterName: `${inviter.first_name} ${inviter.last_name}`,
                role,
            });
        } catch (err) {
            logger.error({ err, calendarId, invitee: maskEmail(email) }, "failed to send calendar invitation");
        }
        if (invited) {
            await notificationsService.notifyCalendarShared(invited._id, calendar, {
                inviterId: inviter._id,
                inviterName: `${inviter.first_name} ${inviter.last_name}`,
                role,
            });
        }

        return this.getById(userId, calendarId);
    }

    async updateMemberRole(userId, calendarId, memberId, role) {
        const { calendar, member } = await this.getAccess(calendarId, userId);
        this.#requireRole(member, ROLES.OWNER);

        const target = calendar.members.find(item => item.user_id.equals(memberId));
        if (!target) throw createHttpError.NotFound("Member not found");
        if (target.role === ROLES.OWNER) {
            throw createHttpError.Forbidden("The role of the owner cannot be changed");
        }

        target.role = role;
        await calendar.save();
        logger.info({ userId, calendarId, memberId, role }, "calendar member role changed");

        return this.getById(userId, calendarId);
    }

    async removeMember(userId, calendarId, memberId) {
        const { calendar, member } = await this.getAccess(calendarId, userId);
        const isSelf = String(memberId) === String(userId);
        if (!isSelf) this.#requireRole(member, ROLES.OWNER);

        const target = calendar.members.find(item => item.user_id.equals(memberId));
        if (!target) throw createHttpError.NotFound("Member not found");
        if (target.role === ROLES.OWNER) {
            throw createHttpError.Forbidden("The owner cannot leave the calendar, delete it instead");
        }

        await Calendar.updateOne({ _id: calendar._id }, { $pull: { members: { user_id: memberId } } });
        await notificationsService.removeByCalendar(calendar._id, memberId);
        logger.info({ userId, calendarId, memberId }, isSelf ? "member left the calendar" : "member removed from the calendar");
    }

    async removeInvite(userId, calendarId, email) {
        const { calendar, member } = await this.getAccess(calendarId, userId);
        this.#requireRole(member, ROLES.OWNER);

        const { modifiedCount } = await Calendar.updateOne({ _id: calendar._id }, { $pull: { pending_invites: { email } } });
        if (!modifiedCount) throw createHttpError.NotFound("Invitation not found");
    }

    async claimPendingInvites(user) {
        const calendars = await Calendar.find({ "pending_invites.email": user.email });
        for (const calendar of calendars) {
            const invite = calendar.pending_invites.find(item => item.email === user.email);
            const { modifiedCount } = await Calendar.updateOne(
                { _id: calendar._id, "members.user_id": { $ne: user._id } },
                { $push: { members: { user_id: user._id, role: invite.role } } },
            );
            await Calendar.updateOne({ _id: calendar._id }, { $pull: { pending_invites: { email: user.email } } });
            logger.info({ userId: user.id, calendarId: calendar.id }, "pending calendar invite accepted");

            if (modifiedCount) {
                const inviter = await UserModel.findById(invite.invited_by).select("first_name last_name");
                await notificationsService.notifyCalendarShared(user._id, calendar, {
                    inviterId: invite.invited_by,
                    inviterName: inviter ? `${inviter.first_name} ${inviter.last_name}` : "Someone",
                    role: invite.role,
                });
            }
        }
    }

    async getAccess(calendarId, userId, { populate = false } = {}) {
        if (!isValidObjectId(calendarId)) throw createHttpError.NotFound("Calendar not found");

        let query = Calendar.findById(calendarId);
        if (populate) query = query.populate("members.user_id", MEMBER_FIELDS);
        const calendar = await query;

        const member = calendar && this.findMember(calendar, userId);
        if (!member) throw createHttpError.NotFound("Calendar not found");

        return { calendar, member };
    }

    findAllOfUser(userId) {
        return Calendar.find({ "members.user_id": userId });
    }

    hasRole(member, minRole) {
        return ROLE_LEVEL[member.role] >= ROLE_LEVEL[minRole];
    }

    #requireRole(member, minRole) {
        if (!this.hasRole(member, minRole)) {
            throw createHttpError.Forbidden("Not enough rights for this action");
        }
    }

    findMember(calendar, userId) {
        return calendar.members.find(item => String(item.user_id?._id ?? item.user_id) === String(userId));
    }

    async #findMainCalendar(userId) {
        const calendars = await Calendar.find({ type: TYPES.MAIN, "members.user_id": userId });
        return calendars.find(calendar => this.findMember(calendar, userId)?.role === ROLES.OWNER) ?? null;
    }

    async #getUser(userId) {
        const user = await UserModel.findById(userId);
        if (!user) throw createHttpError.NotFound("User not found");
        return user;
    }

    #holidaysCalendarDto(user) {
        return {
            id: HOLIDAYS_CALENDAR_ID,
            name: "National holidays",
            description: `National holidays: ${holidaysService.getCountryName(user.region)}`,
            color: user.holidays_color ?? HOLIDAYS_COLOR,
            type: HOLIDAYS_CALENDAR_ID,
            role: "subscriber",
            is_hidden: user.is_holidays_hidden,
            is_readonly: true,
            can_be_hidden: true,
            can_be_deleted: false,
            region: user.region,
        };
    }
}

module.exports = new CalendarsService();
