const nodemailer = require('nodemailer');
const { escapeHtml } = require('../../utils/string');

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
        await this.transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to,
            subject,
            text: `${intro} ${code}\n\n${outro}`,
            html: `<p>${intro}</p><p style="font-size:28px;letter-spacing:6px"><b>${code}</b></p><p>${outro}</p>`,
        });
    }

    async sendEventInvite(to, { eventTitle, startAt, inviterName, eventId }) {
        const link = clientUrl(`/calendar?event=${eventId}`);
        const subject = `Invitation: ${eventTitle}`;
        const when = startAt.toUTCString();
        await this.#send(to, subject,
            `${inviterName} invited you to "${eventTitle}" (${when}).\n\nOpen: ${link}\n\nIf you don't have an account yet, register with this email address.`,
            `<p><b>${escapeHtml(inviterName)}</b> invited you to <b>${escapeHtml(eventTitle)}</b> (${escapeHtml(when)}).</p>` +
            `<p><a href="${escapeHtml(link)}">Open the event</a></p>` +
            `<p>If you don't have an account yet, register with this email address.</p>`);
    }

    async sendEventReminder(to, { eventTitle, startAt, when, eventId }) {
        const link = clientUrl(`/calendar?event=${eventId}`);
        const start = startAt.toUTCString();
        await this.#send(to, `Reminder: ${eventTitle}`,
            `"${eventTitle}" starts ${when} (${start}).\n\nOpen: ${link}`,
            `<p><b>${escapeHtml(eventTitle)}</b> starts ${escapeHtml(when)} (${escapeHtml(start)}).</p>` +
            `<p><a href="${escapeHtml(link)}">Open the event</a></p>`);
    }

    async sendCalendarInvite(to, { calendarName, inviterName, role }) {
        const link = clientUrl("/calendar");
        const subject = `${inviterName} shared the calendar "${calendarName}" with you`;
        await this.#send(to, subject,
            `${inviterName} shared the calendar "${calendarName}" with you as ${role}.\n\nOpen: ${link}\n\nIf you don't have an account yet, register with this email address and the calendar will appear automatically.`,
            `<p><b>${escapeHtml(inviterName)}</b> shared the calendar <b>${escapeHtml(calendarName)}</b> with you as ${escapeHtml(role)}.</p>` +
            `<p><a href="${escapeHtml(link)}">Open Chronos</a></p>` +
            `<p>If you don't have an account yet, register with this email address and the calendar will appear automatically.</p>`);
    }

    async #send(to, subject, text, html) {
        await this.transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to,
            subject,
            text,
            html,
        });
    }
}

module.exports = new MailService();
