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

    async revoke(userId, purpose) {
        await Otp.deleteOne({ user: userId, purpose });
    }

    async verify(userId, purpose, code) {
        const invalid = () => createHttpError.BadRequest("Invalid or expired code");

        const record = await Otp.findOneAndUpdate(
            { user: userId, purpose, expires_at: { $gt: new Date() }, attempts: { $lt: MAX_ATTEMPTS } },
            { $inc: { attempts: 1 } },
            { returnDocument: "after" },
        );
        if (!record) throw invalid();

        const expected = Buffer.from(record.code_hash);
        const actual = Buffer.from(hashCode(userId, purpose, code));
        if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
            throw invalid();
        }

        await record.deleteOne();
    }
}

module.exports = new OtpService();
