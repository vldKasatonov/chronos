const crypto = require("crypto");
const createHttpError = require("http-errors");
const Otp = require("./otp.model");

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const hashCode = (userId, purpose, code) =>
    crypto.createHmac("sha256", process.env.OTP_SECRET)
        .update(`${userId}:${purpose}:${code}`)
        .digest("hex");

class OtpService {

    async issue(userId, purpose) {
        const now = new Date();
        const existing = await Otp.findOne({ user: userId, purpose }).select("created_at").lean();
        if (existing && now - existing.created_at < RESEND_COOLDOWN_MS) {
            return null;
        }

        const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
        const code_hash = hashCode(userId, purpose, code);
        const expires_at = new Date(now.getTime() + OTP_TTL_MS);

        await Otp.findOneAndUpdate(
            { user: userId, purpose },
            { 
                code_hash,
                attempts: 0,
                created_at: now,
                expires_at
            },
            { upsert: true, returnDocument: "after" }
        );

        return code;
    }

    // Whether a code that can still be entered is out (not expired, attempts left).
    async hasActive(userId, purpose) {
        const now = new Date();
        return Boolean(await Otp.exists({
            user: userId, purpose, expires_at: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS },
        }));
    }

    // Seconds until a new code may be sent (0: now).
    async resendIn(userId, purpose) {
        const existing = await Otp.findOne({ user: userId, purpose }).select("created_at").lean();
        if (!existing) return 0;
        const left = RESEND_COOLDOWN_MS - (Date.now() - existing.created_at.getTime());
        return Math.max(0, Math.ceil(left / 1000));
    }

    async revoke(userId, purpose) {
        await Otp.deleteOne({ user: userId, purpose });
    }

    // With `detailed`, a wrong code and a code that no longer works get their own messages: only for a caller
    // that already knows whose code it is (email verification, with its cookie). Otherwise one message for both,
    // so an anonymous request learns nothing about the account.
    async verify(userId, purpose, code, { detailed = false } = {}) {
        const invalid = () => createHttpError.BadRequest("Invalid or expired code");
        const gone = () => detailed
            ? createHttpError(400, "This code no longer works. Please send a new one.", { code: "CODE_EXPIRED" })
            : invalid();

        const record = await Otp.findOneAndUpdate(
            { user: userId, purpose, expires_at: { $gt: new Date() }, attempts: { $lt: MAX_ATTEMPTS } },
            { $inc: { attempts: 1 } },
            { returnDocument: "after" },
        );
        if (!record) throw gone();

        const expected = Buffer.from(record.code_hash);
        const actual = Buffer.from(hashCode(userId, purpose, code));
        if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
            if (!detailed) throw invalid();
            const left = MAX_ATTEMPTS - record.attempts;
            if (left <= 0) throw gone();
            throw createHttpError.BadRequest(`Wrong code. ${left} ${left === 1 ? "attempt" : "attempts"} left.`);
        }

        await record.deleteOne();
    }
}

module.exports = new OtpService();
