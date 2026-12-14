import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { isEmailNotVerifiedError, login } from '../api/auth';
import { normalizeApiError, notifyApiError } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import Input from '../components/Input';
import Button from '../components/Button';
import { validateLogin } from './authValidation';

export default function Login() {
    const [formData, setFormData] = useState({ identifier: '', password: '' });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    // Keeps the query too: a link from an email (/calendar?event=<id>) opens that event after sign-in.
    const from = location.state?.from;
    const destination = from?.pathname ? `${from.pathname}${from.search ?? ''}` : '/';

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const newErrors = validateLogin(formData);
        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        try {
            setLoading(true);
            await login({ ...formData, identifier: formData.identifier.trim() });
            navigate(destination, { replace: true });
        } catch (error) {
            if (isEmailNotVerifiedError(error)) {
                const identifier = formData.identifier.trim().toLowerCase();
                navigate('/verify-email', {
                    state: { email: identifier.includes('@') ? identifier : '' },
                });
                return;
            }
            const normalized = normalizeApiError(error);
            notifyApiError(error);
            setErrors(normalized.fieldErrors);
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome back"
            footer={
                <>
                    Don&apos;t have an account? <Link to="/sign-up">Sign up</Link>
                </>
            }
        >
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {location.state?.notice && (
                    <p className="auth-notice" role="status">{location.state.notice}</p>
                )}
                <Input
                    label="Username or email"
                    name="identifier"
                    value={formData.identifier}
                    onChange={handleChange}
                    error={errors.identifier}
                    autoComplete="username"
                    placeholder="Your username or email"
                />
                <Input
                    label="Password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    error={errors.password}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                />

                <Button loading={loading} loadingText="Signing in...">Sign in</Button>
            </form>
        </AuthLayout>
    );
}