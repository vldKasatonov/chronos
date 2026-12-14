import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { resendVerificationCode, verifyEmail } from '../api/auth';
import { normalizeApiError, notifyApiError } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import Input from '../components/Input';
import Button from '../components/Button';
import { validateVerification } from './authValidation';

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmail() {
    const location = useLocation();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ email: location.state?.email ?? '', otp: '' });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const sentEmail = location.state?.email;
    // After sign-up the code may not have gone out (the mail service failed): then say so.
    const codeSent = Boolean(sentEmail) && location.state?.codeSent !== false;
    const [notice, setNotice] = useState(() => {
        if (!sentEmail) return { text: 'Enter your email and the 6-digit code we sent you.' };
        if (!codeSent) {
            return {
                text: `Your account is created, but we could not send a code to ${sentEmail}. Please send a new code.`,
                failed: true,
            };
        }
        return { text: `We sent a 6-digit code to ${sentEmail}.` };
    });
    // A code was just sent on sign-up, so the first resend waits too.
    const [cooldown, setCooldown] = useState(codeSent ? RESEND_COOLDOWN_SECONDS : 0);

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const timeout = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
        return () => window.clearTimeout(timeout);
    }, [cooldown]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    };

    const goToLogin = (message) => navigate('/sign-in', { replace: true, state: { notice: message } });

    const handleSubmit = async (event) => {
        event.preventDefault();
        const nextErrors = validateVerification(formData);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;

        try {
            setLoading(true);
            await verifyEmail({ email: formData.email.trim().toLowerCase(), otp: formData.otp.trim() });
            goToLogin('Your email is confirmed. You can sign in now.');
        } catch (error) {
            const normalized = normalizeApiError(error);
            if (normalized.status === 409) {
                goToLogin('This email is already confirmed. Please sign in.');
                return;
            }
            notifyApiError(error);
            setErrors({
                ...normalized.fieldErrors,
                ...(normalized.status === 400 && !Object.keys(normalized.fieldErrors).length
                    ? { otp: normalized.message }
                    : {}),
            });
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        const email = formData.email.trim().toLowerCase();
        const emailError = validateVerification({ email, otp: '000000' }).email;
        if (emailError) {
            setErrors((current) => ({ ...current, email: emailError }));
            return;
        }
        try {
            setResending(true);
            await resendVerificationCode(email);
            setNotice({ text: `If ${email} is waiting for confirmation, a new code is on its way.` });
            setCooldown(RESEND_COOLDOWN_SECONDS);
        } catch (error) {
            notifyApiError(error);
            const { status, fieldErrors } = normalizeApiError(error);
            if (fieldErrors.email) {
                setErrors((current) => ({ ...current, email: fieldErrors.email }));
            } else if (!status || status >= 500) {
                // The old text would still promise a code: replace it.
                setNotice({ text: 'We could not send a new code right now. Please try again in a minute.', failed: true });
            }
        } finally {
            setResending(false);
        }
    };

    return (
        <AuthLayout
            title="Confirm email"
            footer={<>Already confirmed? <Link to="/sign-in">Sign in</Link></>}
        >
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <p className={`auth-notice ${notice.failed ? 'is-error' : ''}`} role="status">{notice.text}</p>
                <Input label="Email" name="email" type="email" value={formData.email}
                    onChange={handleChange} error={errors.email} autoComplete="email"
                    placeholder="email@example.com" />
                <Input label="Code" name="otp" value={formData.otp}
                    onChange={handleChange} error={errors.otp} autoComplete="one-time-code"
                    placeholder="123456" />
                <Button loading={loading} loadingText="Confirming...">Confirm</Button>
                <button type="button" className="auth-link-button" onClick={handleResend}
                    disabled={resending || cooldown > 0}>
                    {resending ? 'Sending...' : cooldown > 0 ? `Send a new code in ${cooldown} s` : 'Send a new code'}
                </button>
            </form>
        </AuthLayout>
    );
}
