import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/auth';
import { normalizeApiError, notifyApiError } from '../api/errors';
import AuthLayout from '../components/AuthLayout';
import Input from '../components/Input';
import SearchSelect from '../components/SearchSelect';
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
        // No country is preselected: the user has to choose one.
        region: '',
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
            // The email itself is not passed: the API knows the account from its confirmation cookie.
            navigate('/verify-email', { replace: true, state: { codeSent } });
        } catch (error) {
            const normalized = normalizeApiError(error);
            // Errors about fields are shown under them; a toast only for the rest (taken username, no connection).
            if (Object.keys(normalized.fieldErrors).length) {
                setErrors((current) => ({ ...current, ...normalized.fieldErrors }));
            } else {
                notifyApiError(error);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create an account"
            footer={<>Already have an account? <Link to="/sign-in">Sign in</Link></>}
        >
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <Input label="Username" name="login" value={formData.login}
                    onChange={handleChange} error={errors.login} autoComplete="username"
                    placeholder="username" />
                <div className="auth-form-row">
                    <Input label="First name" name="firstName" value={formData.firstName}
                        onChange={handleChange} error={errors.firstName} autoComplete="given-name"
                        placeholder="First name" />
                    <Input label="Last name" name="lastName" value={formData.lastName}
                        onChange={handleChange} error={errors.lastName} autoComplete="family-name"
                        placeholder="Last name" />
                </div>
                <Input label="Email" name="email" type="email" value={formData.email}
                    onChange={handleChange} error={errors.email} autoComplete="email"
                    placeholder="email@example.com" />
                <SearchSelect label="Country" name="region"
                    hint="Used to show national holidays in your calendar."
                    value={formData.region} options={regionOptions} error={errors.region}
                    emptyText="No countries found" placeholder="Select your country"
                    onChange={(region) => handleChange({ target: { name: 'region', value: region } })} />
                <Input label="Password" name="password" type="password" value={formData.password}
                    onChange={handleChange} error={errors.password} autoComplete="new-password"
                    placeholder="At least 8 characters" />
                <Input label="Confirm password" name="confirmPassword" type="password"
                    value={formData.confirmPassword} onChange={handleChange}
                    error={errors.confirmPassword} autoComplete="new-password"
                    placeholder="Repeat your password" />
                <Button loading={loading} loadingText="Signing up...">Sign up</Button>
            </form>
        </AuthLayout>
    );
}
