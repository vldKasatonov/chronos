const nodemailer = require('nodemailer');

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
}

module.exports = new MailService();