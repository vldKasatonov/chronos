const jwt = require("jsonwebtoken");
const createHttpError = require("http-errors");

// After sign-up (or a sign-in to an account that is not confirmed yet) the browser gets this httpOnly cookie.
// It says which account is waiting for its email code, so the confirmation page never asks for the email,
// and the confirm and resend endpoints serve only the browser that has just proven the password.
const COOKIE_NAME = "pendingVerification";
const TTL_MS = 30 * 60 * 1000;
const PURPOSE = "email_verification";
const EXPIRED_MESSAGE = "Verification session has expired. Please sign in to get a new code.";

const cookieOptions = () => ({
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    // Only the auth endpoints need it.
    path: "/api/auth",
});

function set(res, userId) {
    const token = jwt.sign({ sub: String(userId), purpose: PURPOSE }, process.env.OTP_SECRET, {
        expiresIn: Math.floor(TTL_MS / 1000),
    });
    res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: TTL_MS });
}

function clear(res) {
    res.clearCookie(COOKIE_NAME, cookieOptions());
}

// The id of the account waiting for confirmation, or null when the cookie is missing, forged or expired.
function read(req) {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) return null;
    try {
        const payload = jwt.verify(token, process.env.OTP_SECRET);
        return payload.purpose === PURPOSE ? payload.sub : null;
    } catch {
        return null;
    }
}

// Middleware: lets the request through only with a valid cookie and puts the account id on req.
function require_(req, res, next) {
    const userId = read(req);
    if (!userId) {
        clear(res);
        return next(createHttpError.Unauthorized(EXPIRED_MESSAGE));
    }
    req.pendingUserId = userId;
    next();
}

module.exports = { set, clear, read, require: require_, EXPIRED_MESSAGE };
