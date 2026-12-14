import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateRegion } from '../api/auth';
import FloatingDots from '../components/FloatingDots';
import useRegionOptions from '../hooks/useRegionOptions';
import { useAuth } from '../context/AuthContext.js';
import './Profile.css';

export default function Profile() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const fullName = user?.fullName ?? '';
    const login = user?.login ?? '';
    const email = user?.email ?? '';
    const [region, setRegion] = useState(user?.region ?? 'UA');
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const regionOptions = useRegionOptions(region);
    const initial = fullName.trim().charAt(0).toUpperCase() || '?';

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSaving(true);
        setError('');
        setSaved(false);
        try {
            const updated = await updateRegion(region);
            if (!updated) {
                setError('Your profile could not be saved. Please sign in again.');
                return;
            }
            setRegion(updated.region ?? region);
            setSaved(true);
        } catch (saveError) {
            setError(saveError.response?.data?.message || 'Your region could not be saved. Please try again.');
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
            <section className="profile-shell" aria-labelledby="profile-title">
                <header className="profile-page-header">
                    <button type="button" className="profile-back" onClick={() => navigate('/')}>
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="m15 6-6 6 6 6" />
                        </svg>
                        Calendar
                    </button>
                    <div className="profile-heading">
                        <h1 id="profile-title">Profile settings</h1>
                    </div>
                </header>

                <div className="profile-card">
                    <aside className="profile-summary">
                        <div className="profile-avatar-wrap">
                            <span className="profile-avatar" aria-hidden="true">{initial}</span>
                        </div>
                        <h2>{fullName.trim() || 'Your name'}</h2>
                        <p>@{login || 'username'}</p>
                    </aside>

                    <form className="profile-form" onSubmit={handleSubmit}>
                        <div className="profile-form-heading">
                            <h2>Account details</h2>
                            <p>These details are managed by the account service and cannot be changed here yet.</p>
                        </div>

                        <div className="profile-fields-grid">
                            <label className="profile-field" htmlFor="profile-name">
                                <span>Display name</span>
                                <input id="profile-name" name="fullName" autoComplete="name"
                                    value={fullName} readOnly />
                            </label>

                            <label className="profile-field" htmlFor="profile-login">
                                <span>Username</span>
                                <input id="profile-login" name="login" autoComplete="username"
                                    value={login} readOnly />
                            </label>

                            <label className="profile-field" htmlFor="profile-email">
                                <span>Email address</span>
                                <input id="profile-email" name="email" type="email"
                                    autoComplete="email" value={email} readOnly />
                            </label>

                            <label className="profile-field" htmlFor="profile-region">
                                <span>Region</span>
                                <select id="profile-region" value={region}
                                    onChange={(event) => {
                                        setRegion(event.target.value);
                                        setSaved(false);
                                        setError('');
                                    }}>
                                    {regionOptions.map((item) => (
                                        <option key={item.value} value={item.value}>{item.label}</option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        {error && <p className="profile-feedback is-error" role="alert">{error}</p>}
                        {saved && <p className="profile-feedback is-success" role="status">Changes saved.</p>}

                        <footer className="profile-form-actions">
                            <button type="button" className="profile-logout" onClick={handleLogout}
                                disabled={loggingOut}>
                                {loggingOut ? 'Logging out...' : 'Log out'}
                            </button>
                            <button type="submit" className="profile-save" disabled={saving}>
                                {saving ? 'Saving...' : 'Save changes'}
                            </button>
                        </footer>
                    </form>
                </div>
            </section>
        </main>
    );
}
