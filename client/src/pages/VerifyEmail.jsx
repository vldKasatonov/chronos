import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getVerificationStatus, resendVerificationCode, verifyEmail } from '../api/auth';
import { normalizeApiError, notifyApiError } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import CodeInput from '../components/CodeInput';
import Button from '../components/Button';
import { validateVerification } from './authValidation';

const EXPIRED_TEXT = 'Your verification session has expired. Sign in to get a new code.';
// What to do with the code, said after it goes out (the API keeps a code for 10 minutes).
// Each line of a hint starts on its own line under the main text.
const CODE_HINT = ['It works for 10 minutes.', 'Can\'t find it? Check your spam folder.'];

// 42 -> "0:42"
const formatCountdown = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const CODE_EXPIRED_TEXT = 'This code no longer works. Please send a new one.';

// The account is known to the API from the confirmation cookie set on sign-up or sign-in,
// so the page asks only for the code and shows the address it went to.
export default function VerifyEmail() {
    const location = useLocation();
    const navigate = useNavigate();
    // 'loading' until the API says which address is being confirmed.
    const [stage, setStage] = useState('loading');
    const [otp, setOtp] = useState('');
    const [error, setError] = useState();
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [notice, setNotice] = useState({ text: '' });
    const [cooldown, setCooldown] = useState(0);
    const [email, setEmail] = useState('');
    // The last code expired or ran out of attempts: Verify waits for a new code.
    const [codeExpired, setCodeExpired] = useState(false);

    const expireCode = () => {
        setCodeExpired(true);
        setError(CODE_EXPIRED_TEXT);
    };

    const goToLogin = (message) => navigate('/sign-in', { replace: true, state: { notice: message } });

    // No confirmation session (401) or an address confirmed meanwhile (409) leaves nothing to do here.
    // Opened without a session, the page just goes to sign-in (signing in to an unconfirmed account brings
    // the person back here with a code); a session that ran out while the page was open is explained.
    const handleSessionError = (status, { onOpen = false } = {}) => {
        if (status === 401) {
            if (onOpen) navigate('/sign-in', { replace: true });
            else goToLogin(EXPIRED_TEXT);
            return true;
        }
        if (status === 409) {
            goToLogin('This email is already verified. Please sign in.');
            return true;
        }
        return false;
    };

    useEffect(() => {
        let cancelled = false;
        // After sign-up the code may not have gone out (the mail service failed): then say so.
        const codeSent = location.state?.codeSent !== false;
        getVerificationStatus()
            .then(({ email, resend_in: resendIn, code_active: codeActive }) => {
                if (cancelled) return;
                setEmail(email);
                setStage('ready');
                setCooldown(resendIn ?? 0);
                if (!codeSent) {
                    setCodeExpired(true);
                    setNotice({ text: `Your account is created, but we could not send a code to ${email}.`, hint: ['Please send a new code.'], failed: true });
                    return;
                }
                setNotice({ text: `Code sent to ${email}.`, hint: CODE_HINT });
                if (codeActive === false) expireCode();
            })
            .catch((requestError) => {
                if (cancelled) return;
                const { status } = normalizeApiError(requestError);
                if (handleSessionError(status, { onOpen: true })) return;
                notifyApiError(requestError);
                setStage('ready');
                setNotice({ text: 'Enter the 6-digit code we sent to your email.' });
            });
        return () => { cancelled = true; };
        // Runs once, when the page opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const timeout = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
        return () => window.clearTimeout(timeout);
    }, [cooldown]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (codeExpired) return;
        const nextError = validateVerification({ otp }).otp;
        setError(nextError);
        if (nextError) return;

        try {
            setLoading(true);
            await verifyEmail(otp.trim());
            goToLogin('Your email is verified. You can sign in now.');
        } catch (requestError) {
            const normalized = normalizeApiError(requestError);
            if (handleSessionError(normalized.status)) return;
            if (requestError?.response?.data?.code === 'CODE_EXPIRED') {
                expireCode();
                return;
            }
            // A message about the code goes under the boxes; only what the form can't show becomes a toast.
            const codeError = normalized.fieldErrors.otp ?? (normalized.status === 400 ? normalized.message : undefined);
            if (codeError) setError(codeError);
            else notifyApiError(requestError);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        try {
            setResending(true);
            const { sent, resend_in: resendIn } = await resendVerificationCode();
            if (sent) {
                setNotice({ text: `New code sent${email ? ` to ${email}` : ''}.`, hint: CODE_HINT });
                setOtp('');
                setError(undefined);
                setCodeExpired(false);
            }
            setCooldown(resendIn ?? 0);
        } catch (requestError) {
            const { status } = normalizeApiError(requestError);
            if (handleSessionError(status)) return;
            notifyApiError(requestError);
            if (!status || status >= 500) {
                // The old text would still promise a code: replace it.
                setNotice({ text: 'We could not send a new code right now. Please try again in a minute.', failed: true });
            }
        } finally {
            setResending(false);
        }
    };

    return (
        <AuthLayout
            title="Verify email"
        >
            {stage === 'loading' && <p className="auth-notice" role="status">Loading...</p>}

            {stage === 'ready' && (
                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <p className={`auth-notice ${notice.failed ? 'is-error' : ''}`} role="status">
                        {notice.text}
                        {notice.hint?.map((line) => <span key={line}><br />{line}</span>)}
                    </p>
                    <CodeInput label="Verification code" hideLabel name="otp" value={otp} error={error}
                        onChange={(value) => {
                            setOtp(value);
                            // A dead code stays explained until a new one is sent.
                            if (!codeExpired) setError(undefined);
                        }} />
                    <Button loading={loading} loadingText="Verifying..." disabled={loading || codeExpired}>
                        Verify
                    </Button>
                    <button type="button" className="auth-link-button" onClick={handleResend}
                        disabled={resending || cooldown > 0}>
                        {resending ? 'Sending...' : cooldown > 0 ? `Resend code in ${formatCountdown(cooldown)}` : 'Resend code'}
                    </button>
                </form>
            )}
        </AuthLayout>
    );
}
