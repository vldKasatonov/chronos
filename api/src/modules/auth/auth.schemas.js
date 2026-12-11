const { z } = require("zod");

const name = z.string().trim().min(1).max(32).regex(/^\p{L}[\p{L}' -]*$/u);
const email = z.string().email().toLowerCase();
const password = z.string().min(8).max(64).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/);
const region = z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Region must be a 2-letter country code");

const otp = z.union([z.string(), z.number()])
    .transform(v => String(v).trim().padStart(6, "0"))
    .pipe(z.string().regex(/^\d{6}$/));

const signUp = z.object({
    first_name: name,
    last_name: name,
    username: z.string().trim().toLowerCase().min(5).max(32).regex(/^[a-z0-9_]+$/),
    email,
    password,
});

const signIn = z.object({
    username: z.string().trim().toLowerCase().min(1).max(32),
    password: z.string().min(1).max(64),
});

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