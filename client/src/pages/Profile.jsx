import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateProfile } from '../api/auth';
import { migrateLocalEmailReferences } from '../api/calendar';
import FloatingDots from '../components/FloatingDots';
import { useAuth } from '../context/AuthContext.js';
import './Profile.css';

const REGIONS = [
    { value: 'UA', label: 'Ukraine' },
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'CA', label: 'Canada' },
    { value: 'PL', label: 'Poland' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
];
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const USERNAME_REGEX = /^[a-z0-9_]{5,32}$/i;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const MAX_AVATAR_DIMENSION = 256;

async function optimizeAvatar(file) {
    const bitmap = await createImageBitmap(file);
    try {
        const scale = Math.min(1, MAX_AVATAR_DIMENSION / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Image processing is unavailable.');

        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', 0.82);
    } finally {
        bitmap.close();
    }
}

export default function Profile() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [fullName, setFullName] = useState(user?.fullName ?? '');
    const [login, setLogin] = useState(user?.login ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [region, setRegion] = useState(user?.region ?? 'UA');
    const [avatar, setAvatar] = useState(user?.avatar ?? '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const initial = fullName.trim().charAt(0).toUpperCase() || '?';

    const handleAvatarChange = async (event) => {
        const input = event.currentTarget;
        const [file] = event.target.files ?? [];
        if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setError('Choose a JPG, PNG, or WebP image.');
            event.target.value = '';
            return;
        }
        if (file.size > MAX_AVATAR_SIZE) {
            setError('Avatar image must be 2 MB or smaller.');
            event.target.value = '';
            return;
        }

        try {
            setAvatar(await optimizeAvatar(file));
            setSaved(false);
            setError('');
        } catch {
            setError('The selected image could not be processed. Choose another image.');
        } finally {
            input.value = '';
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const normalizedName = fullName.trim();
        const normalizedLogin = login.trim().toLowerCase();
        const normalizedEmail = email.trim().toLowerCase();
        const changingPassword = Boolean(currentPassword || newPassword || confirmPassword);

        if (!normalizedName) {
            setError('Enter your display name.');
            setSaved(false);
            return;
        }
        if (!USERNAME_REGEX.test(normalizedLogin)) {
            setError('Username must be 5–32 letters, numbers, or underscores.');
            setSaved(false);
            return;
        }
        if (!EMAIL_REGEX.test(normalizedEmail)) {
            setError('Enter a valid email address.');
            setSaved(false);
            return;
        }
        if (changingPassword) {
            if (!currentPassword) {
                setError('Enter your current password to change your password.');
                setSaved(false);
                return;
            }
            if (!PASSWORD_REGEX.test(newPassword)) {
                setError('Use 8–64 characters with uppercase, lowercase, and a number.');
                setSaved(false);
                return;
            }
            if (newPassword !== confirmPassword) {
                setError('The new passwords do not match.');
                setSaved(false);
                return;
            }
        }

        setSaving(true);
        setError('');
        setSaved(false);
        try {
            const updated = updateProfile({
                avatar,
                currentPassword: changingPassword ||
                    normalizedLogin !== user?.login ||
                    normalizedEmail !== user?.email
                    ? currentPassword
                    : undefined,
                email: normalizedEmail,
                fullName: normalizedName,
                login: normalizedLogin,
                newPassword: changingPassword ? newPassword : undefined,
                region,
            });
            if (!updated) {
                setError('Your profile could not be saved. Please sign in again.');
                return;
            }

            if (user?.email && updated.email !== user.email) {
                migrateLocalEmailReferences(user.email, updated.email);
            }
            setFullName(updated.fullName);
            setLogin(updated.login);
            setEmail(updated.email);
            setAvatar(updated.avatar ?? '');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setSaved(true);
        } catch (saveError) {
            setError(saveError.message || 'Your profile could not be saved. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            navigate('/login', { replace: true });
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
                            {avatar ? (
                                <img className="profile-avatar" src={avatar} alt="" />
                            ) : (
                                <span className="profile-avatar" aria-hidden="true">{initial}</span>
                            )}
                            <input id="profile-avatar" className="profile-avatar-input"
                                type="file" accept="image/jpeg,image/png,image/webp"
                                onChange={handleAvatarChange} />
                            <label className="profile-avatar-action" htmlFor="profile-avatar">
                                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <path d="M4 7h3l1.5-2h7L17 7h3v12H4V7Z" />
                                    <circle cx="12" cy="13" r="3.5" />
                                </svg>
                                Change photo
                            </label>
                            {avatar && (
                                <button type="button" className="profile-avatar-remove"
                                    onClick={() => {
                                        setAvatar('');
                                        setSaved(false);
                                    }}>
                                    Remove photo
                                </button>
                            )}
                        </div>
                        <h2>{fullName.trim() || 'Your name'}</h2>
                        <p>@{login || 'username'}</p>
                    </aside>

                    <form className="profile-form" onSubmit={handleSubmit}>
                        <div className="profile-form-heading">
                            <h2>Account details</h2>
                        </div>

                        <div className="profile-fields-grid">
                            <label className="profile-field" htmlFor="profile-name">
                                <span>Display name</span>
                                <input id="profile-name" name="fullName" autoComplete="name"
                                    value={fullName} maxLength={65}
                                    onChange={(event) => {
                                        setFullName(event.target.value);
                                        setSaved(false);
                                        setError('');
                                    }} />
                            </label>

                            <label className="profile-field" htmlFor="profile-login">
                                <span>Username</span>
                                <input id="profile-login" name="login" autoComplete="username"
                                    value={login} maxLength={32}
                                    onChange={(event) => {
                                        setLogin(event.target.value);
                                        setSaved(false);
                                        setError('');
                                    }} />
                            </label>

                            <label className="profile-field" htmlFor="profile-email">
                                <span>Email address</span>
                                <input id="profile-email" name="email" type="email"
                                    autoComplete="email" value={email}
                                    onChange={(event) => {
                                        setEmail(event.target.value);
                                        setSaved(false);
                                        setError('');
                                    }} />
                            </label>

                            <label className="profile-field" htmlFor="profile-region">
                                <span>Region</span>
                                <select id="profile-region" value={region}
                                    onChange={(event) => {
                                        setRegion(event.target.value);
                                        setSaved(false);
                                    }}>
                                    {REGIONS.map((item) => (
                                        <option key={item.value} value={item.value}>{item.label}</option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        <section className="profile-password-section" aria-labelledby="profile-password-title">
                            <div className="profile-form-heading">
                                <h2 id="profile-password-title">Change password</h2>
                                <p>Leave these fields blank to keep your current password.</p>
                            </div>
                            <div className="profile-fields-grid profile-password-grid">
                                <label className="profile-field" htmlFor="profile-current-password">
                                    <span>Current password</span>
                                    <input id="profile-current-password" type="password"
                                        autoComplete="current-password" value={currentPassword}
                                        onChange={(event) => {
                                            setCurrentPassword(event.target.value);
                                            setError('');
                                            setSaved(false);
                                        }} />
                                </label>
                                <label className="profile-field" htmlFor="profile-new-password">
                                    <span>New password</span>
                                    <input id="profile-new-password" type="password"
                                        autoComplete="new-password" value={newPassword}
                                        onChange={(event) => {
                                            setNewPassword(event.target.value);
                                            setError('');
                                            setSaved(false);
                                        }} />
                                </label>
                                <label className="profile-field" htmlFor="profile-confirm-password">
                                    <span>Confirm new password</span>
                                    <input id="profile-confirm-password" type="password"
                                        autoComplete="new-password" value={confirmPassword}
                                        onChange={(event) => {
                                            setConfirmPassword(event.target.value);
                                            setError('');
                                            setSaved(false);
                                        }} />
                                </label>
                            </div>
                        </section>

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
