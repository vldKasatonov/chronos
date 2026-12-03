import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import { normalizeApiError } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import FormSelect from '../components/FormSelect';
import Input from '../components/Input';
import Button from '../components/Button';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const USERNAME_REGEX = /^[a-z0-9_]{5,32}$/i;
const NAME_REGEX = /^[A-Za-z]{1,32}$/;
const REGIONS = [
    { value: 'UA', label: 'Ukraine' },
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'CA', label: 'Canada' },
    { value: 'PL', label: 'Poland' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
];

export default function Register() {
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        login: '',
        email: '',
        password: '',
        confirmPassword: '',
        region: 'UA',
    });
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    };

    const validate = () => {
        const nextErrors = {};
        if (!NAME_REGEX.test(formData.firstName.trim())) {
            nextErrors.firstName = 'Use 1–32 English letters.';
        }
        if (!NAME_REGEX.test(formData.lastName.trim())) {
            nextErrors.lastName = 'Use 1–32 English letters.';
        }
        if (!USERNAME_REGEX.test(formData.login.trim())) {
            nextErrors.login = 'Use 5–32 letters, numbers, or underscores.';
        }
        if (!formData.email.trim()) {
            nextErrors.email = 'Email is required.';
        } else if (!EMAIL_REGEX.test(formData.email.trim())) {
            nextErrors.email = 'Enter a valid email address.';
        }
        if (formData.password.length < 8 || formData.password.length > 64 ||
            !/[A-Z]/.test(formData.password) || !/[a-z]/.test(formData.password) ||
            !/[0-9]/.test(formData.password)) {
            nextErrors.password = 'Use 8–64 characters with uppercase, lowercase, and a number.';
        }
        if (!formData.confirmPassword) {
            nextErrors.confirmPassword = 'Please confirm your password.';
        } else if (formData.password !== formData.confirmPassword) {
            nextErrors.confirmPassword = 'Passwords do not match.';
        }
        return nextErrors;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const nextErrors = validate();
        setErrors(nextErrors);
        setServerError('');
        if (Object.keys(nextErrors).length) return;

        try {
            setLoading(true);
            await register({
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                login: formData.login.trim().toLowerCase(),
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
                region: formData.region,
            });
            navigate('/login', { replace: true });
        } catch (error) {
            const normalized = normalizeApiError(error);
            setServerError(normalized.message);
            setErrors((current) => ({ ...current, ...normalized.fieldErrors }));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Registration"
            footer={<>Have an account? <Link to="/login">Login</Link></>}
        >
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <Input label="First name:" name="firstName" value={formData.firstName}
                    onChange={handleChange} error={errors.firstName} autoComplete="given-name"
                    placeholder="First name" />
                <Input label="Last name:" name="lastName" value={formData.lastName}
                    onChange={handleChange} error={errors.lastName} autoComplete="family-name"
                    placeholder="Last name" />
                <Input label="Username:" name="login" value={formData.login}
                    onChange={handleChange} error={errors.login} autoComplete="username"
                    placeholder="username" />
                <Input label="Email:" name="email" type="email" value={formData.email}
                    onChange={handleChange} error={errors.email} autoComplete="email"
                    placeholder="email@example.com" />
                <FormSelect label="Country/region for national holidays:" name="region"
                    value={formData.region} onChange={handleChange} error={errors.region} options={REGIONS} />
                <Input label="Password:" name="password" type="password" value={formData.password}
                    onChange={handleChange} error={errors.password} autoComplete="new-password"
                    placeholder="At least 8 characters" />
                <Input label="Password confirmation:" name="confirmPassword" type="password"
                    value={formData.confirmPassword} onChange={handleChange}
                    error={errors.confirmPassword} autoComplete="new-password"
                    placeholder="Repeat your password" />
                {serverError && <p className="auth-error" role="alert">{serverError}</p>}
                <Button loading={loading} loadingText="Registering...">Sign up</Button>
            </form>
        </AuthLayout>
    );
}
