import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateProfile } from '../api/auth';
import { getFieldErrors, notifyApiError } from '../api/errors';
import BackToHome from '../components/BackToHome';
import FloatingDots from '../components/FloatingDots';
import Input from '../components/Input';
import SearchSelect from '../components/SearchSelect';
import useRegionOptions from '../hooks/useRegionOptions';
import { useAuth } from '../context/AuthContext.js';
import { notifySuccess } from '../utils/notifySuccess';
import { validateProfile } from './authValidation';
import './Profile.css';

export default function Profile() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const fullName = user?.fullName ?? '';
    const login = user?.login ?? '';
    const email = user?.email ?? '';
    const [formData, setFormData] = useState({ login, region: user?.region ?? 'UA' });
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const regionOptions = useRegionOptions(formData.region);
    const hasChanges = formData.login.trim().toLowerCase() !== login
        || formData.region !== (user?.region ?? 'UA');
    const initial = fullName.trim().charAt(0).toUpperCase() || '?';

    const change = (name, value) => {
        setFormData((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const nextErrors = validateProfile(formData);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;

        setSaving(true);
        try {
            const updated = await updateProfile({
                login: formData.login.trim().toLowerCase(),
                region: formData.region,
            });
            if (updated) {
                setFormData({ login: updated.login, region: updated.region });
                notifySuccess('Your changes are saved.');
            }
        } catch (error) {
            // Errors about fields are shown under them, a toast is only for the rest.
            const fieldErrors = error.response?.status === 409
                ? { login: 'This username is already taken.' }
                : getFieldErrors(error);
            setErrors(fieldErrors);
            if (!Object.keys(fieldErrors).length) notifyApiError(error);
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            navigate('/sign-in', { replace: true });
        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <main className="profile-page">
            <FloatingDots count={40} />
            <nav className="profile-back" aria-label="Site">
                <BackToHome />
            </nav>
            <section className="profile-shell" aria-labelledby="profile-title">
                <div className="profile-card">
                    <div className="profile-summary">
                        <h1 id="profile-title">Profile</h1>
                        <div className="profile-avatar-wrap">
                            <span className="profile-avatar" aria-hidden="true">{initial}</span>
                        </div>
                        <h2>{fullName.trim() || 'Your name'}</h2>
                        <p>@{login || 'username'}</p>
                    </div>

                    <form className="profile-form" onSubmit={handleSubmit}>
                        {/* The fields that can be changed go first. */}
                        <div className="profile-fields-grid">
                            <Input label="Username" name="login" value={formData.login} error={errors.login}
                                onChange={(event) => change('login', event.target.value)}
                                autoComplete="username" />
                            <SearchSelect label="Country" name="region" value={formData.region}
                                options={regionOptions} error={errors.region}
                                emptyText="No countries found" placeholder="Select your country"
                                onChange={(region) => change('region', region)} />
                            <Input label="Full name" name="fullName" value={fullName} disabled />
                            <Input label="Email address" name="email" type="email" value={email} disabled />
                        </div>

                        <footer className="profile-form-actions">
                            <button type="button" className="profile-logout" onClick={handleLogout}
                                disabled={loggingOut}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                    aria-hidden="true">
                                    <path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
                                </svg>
                                {loggingOut ? 'Signing out...' : 'Sign out'}
                            </button>
                            <button type="submit" className="profile-save"
                                disabled={saving || !hasChanges}>
                                {saving ? 'Saving...' : 'Save changes'}
                            </button>
                        </footer>
                    </form>
                </div>
            </section>
        </main>
    );
}
