import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import { normalizeApiError, notifyApiError } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import FormSelect from '../components/FormSelect';
import Input from '../components/Input';
import Button from '../components/Button';
import useRegionOptions from '../hooks/useRegionOptions';
import { validateRegistration } from './authValidation';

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
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const regionOptions = useRegionOptions(formData.region);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const nextErrors = validateRegistration(formData);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;

        try {
            setLoading(true);
            const email = formData.email.trim().toLowerCase();
            const created = await register({
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                login: formData.login.trim().toLowerCase(),
                email,
                password: formData.password,
                region: formData.region,
            });
            // The API sends a confirmation code; login is refused until it is entered.
            // verification_sent is false when the email could not be sent.
            const codeSent = created?.verification_sent !== false;
            navigate('/verify-email', { replace: true, state: { email, codeSent } });
        } catch (error) {
            const normalized = normalizeApiError(error);
            notifyApiError(error);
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
                    value={formData.region} onChange={handleChange} error={errors.region} options={regionOptions} />
                <Input label="Password:" name="password" type="password" value={formData.password}
                    onChange={handleChange} error={errors.password} autoComplete="new-password"
                    placeholder="At least 8 characters" />
                <Input label="Password confirmation:" name="confirmPassword" type="password"
                    value={formData.confirmPassword} onChange={handleChange}
                    error={errors.confirmPassword} autoComplete="new-password"
                    placeholder="Repeat your password" />
                <Button loading={loading} loadingText="Registering...">Sign up</Button>
            </form>
        </AuthLayout>
    );
}
