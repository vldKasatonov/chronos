const nodemailer = require('nodemailer');
const { escapeHtml } = require('../../utils/string');
const { renderEmail } = require('./layout');

const clientUrl = (path = "") => `${process.env.CLIENT_BASE_URL || "http://localhost:5000"}${path}`;

const TEMPLATES = {
    email_verification: {
        subject: "Verify your email",
        intro: "Use this code to verify your email address:",
    },
    password_reset: {
        subject: "Reset your password",
        intro: "Use this code to reset your password:",
    },
};

// Who the mail is from, as the inbox shows it: "Chronos <address>" instead of a bare address.
// The address is the SMTP account (Gmail sends only from it or its verified aliases); SMTP_FROM may set
// another address, or a whole "Name <address>" that is used as it is.
function sender() {
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    if (from?.includes("<")) return from;
    return { name: process.env.MAIL_FROM_NAME || "Chronos", address: from };
}

class MailService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: Number(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_PORT == 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASSWORD,
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000,
        });
    }

    async sendOtp(to, code, purpose, ttlMinutes) {
        const { subject, intro } = TEMPLATES[purpose];
        const outro = `The code expires in ${ttlMinutes} minutes. If you didn't request it, just ignore this email.`;
        await this.#send(to, subject,
            `${intro} ${code}\n\n${outro}`,
            renderEmail({
                preheader: `Your code: ${code}`,
                lines: [escapeHtml(intro)],
                code,
                footnote: escapeHtml(outro),
                siteUrl: clientUrl(),
            }));
    }

    async sendEventInvite(to, { eventTitle, startAt, inviterName, eventId }) {
        const link = clientUrl(`/calendar?event=${eventId}`);
        const subject = `Invitation: ${eventTitle}`;
        const when = startAt.toUTCString();
        await this.#send(to, subject,
            `${inviterName} invited you to "${eventTitle}" (${when}).\n\nOpen: ${link}\n\nIf you don't have an account yet, register with this email address.`,
            renderEmail({
                preheader: `${inviterName} invited you to ${eventTitle}`,
                lines: [
                    `<b>${escapeHtml(inviterName)}</b> invited you to <b>${escapeHtml(eventTitle)}</b>.`,
                    escapeHtml(when),
                ],
                action: { label: "Open the event", url: link },
                footnote: "If you don't have an account yet, register with this email address.",
                siteUrl: clientUrl(),
            }));
    }

    // A reminder of the whole day has no hour to tell about, only the day.
    async sendEventReminder(to, { eventTitle, startAt, when, eventId, isAllDay = false }) {
        const link = clientUrl(`/calendar?event=${eventId}`);
        const start = startAt.toUTCString();
        const text = isAllDay ? "is today" : `starts ${when}`;
        await this.#send(to, `Reminder: ${eventTitle}`,
            `"${eventTitle}" ${text}${isAllDay ? "" : ` (${start})`}.\n\nOpen: ${link}`,
            renderEmail({
                preheader: `${eventTitle} ${text}`,
                lines: [
                    `<b>${escapeHtml(eventTitle)}</b> ${escapeHtml(text)}.`,
                    ...(isAllDay ? [] : [escapeHtml(start)]),
                ],
                action: { label: "Open the event", url: link },
                siteUrl: clientUrl(),
            }));
    }

    async sendCalendarInvite(to, { calendarName, inviterName, role }) {
        const link = clientUrl("/calendar");
        const subject = `${inviterName} shared the calendar "${calendarName}" with you`;
        await this.#send(to, subject,
            `${inviterName} shared the calendar "${calendarName}" with you as ${role}.\n\nOpen: ${link}\n\nIf you don't have an account yet, register with this email address and the calendar will appear automatically.`,
            renderEmail({
                preheader: `${inviterName} shared ${calendarName} with you`,
                lines: [
                    `<b>${escapeHtml(inviterName)}</b> shared the calendar <b>${escapeHtml(calendarName)}</b> with you as ${escapeHtml(role)}.`,
                ],
                action: { label: "Open Chronos", url: link },
                footnote: "If you don't have an account yet, register with this email address and the calendar will appear automatically.",
                siteUrl: clientUrl(),
            }));
    }

    async #send(to, subject, text, html) {
        await this.transporter.sendMail({
            from: sender(),
            to,
            subject,
            text,
            html,
        });
    }
}

module.exports = new MailService();
