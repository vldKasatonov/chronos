const { z } = require("zod");

const name = z.string().trim().min(1).max(32).regex(/^\p{L}[\p{L}' -]*$/u);
const email = z.string().email().toLowerCase();
const region = z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Region must be a 2-letter country code");
const password = z.string().min(8).max(64).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/);

const otp = z.union([z.string(), z.number()])
    .transform(v => String(v).trim().padStart(6, "0"))
    .pipe(z.string().regex(/^\d{6}$/));

const signUp = z.object({
    first_name: name,
    last_name: name,
    username: z.string().trim().toLowerCase().min(5).max(32).regex(/^[a-z0-9_]+$/),
    email,
    password,
    region,
});

// The client may send "username" (old contract) or "identifier" (username or email).
const signIn = z.object({
    identifier: z.string().trim().toLowerCase().min(1).max(254).optional(),
    username: z.string().trim().toLowerCase().min(1).max(254).optional(),
    password: z.string().min(1).max(64),
})
    .refine(data => data.identifier || data.username, "Username or email is required")
    .transform(({ identifier, username, password }) => ({ identifier: identifier ?? username, password }));

const verifyEmail = z.object({ email, otp });
const resendOtp = z.object({ email });
const forgotPassword = z.object({ email });
const resetPassword = z.object({ email, otp, password });

module.exports = {
    name,
    region,
    signUp,
    signIn,
    verifyEmail,
    resendOtp,
    forgotPassword,
    resetPassword,
};