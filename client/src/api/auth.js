import http from './axiosInstance';
import { clearSession, getStoredUser, getToken, saveSession, updateStoredUser } from './session';

const DEFAULT_REGION = 'UA';

function normalizeUser(user = {}) {
    const fullName = user.fullName
        ?? ([user.first_name, user.last_name].filter(Boolean).join(' ') || '');
    return {
        id: user.id ?? user._id,
        fullName,
        login: user.login ?? user.username ?? '',
        email: user.email ?? '',
        region: user.region ?? DEFAULT_REGION,
        avatar: user.avatar ?? '',
        timeZone: user.timeZone ?? user.time_zone ?? '',
    };
}

export async function register({ firstName, lastName, login, email, password, region }) {
    const { data } = await http.post('/auth/sign-up', {
        first_name: firstName,
        last_name: lastName,
        username: login,
        email,
        password,
        region,
    });
    return data;
}

export async function login({ identifier, password }) {
    const { data } = await http.post('/auth/sign-in', { identifier, password });
    const response = data.data ?? data;
    const token = response.token ?? response.accessToken;
    const user = normalizeUser(response.user);
    saveSession(token, user);
    return { ...response, token, user };
}

export async function logout() {
    try {
        await http.post('/auth/sign-out');
    } catch {
    } finally {
        clearSession();
    }
}

export async function getVerificationStatus() {
    const { data } = await http.get('/auth/verification');
    return data;
}

export async function verifyEmail(otp) {
    const { data } = await http.post('/auth/verify-email', { otp });
    return data;
}

export async function resendVerificationCode() {
    const { data } = await http.post('/auth/resend-otp');
    return data;
}

export const isEmailNotVerifiedError = (error) =>
    error?.response?.status === 403 &&
    /not verified/i.test(error.response.data?.error ?? error.response.data?.message ?? '');

export const isAuthenticated = () => Boolean(getToken());
export const getCurrentUser = () => {
    const user = getStoredUser();
    return user ? normalizeUser(user) : null;
};

export async function updateProfile({ login: username, region, avatar }) {
    if (!getCurrentUser()) return null;
    const { data } = await http.patch('/users/me', {
        username,
        region,
        avatar: avatar || undefined,
    }, { silent: true });
    const updated = updateStoredUser({
        login: data.username,
        region: data.region,
        avatar: data.avatar,
    });
    return updated ? normalizeUser(updated) : null;
}

export async function syncTimeZone() {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    const user = getCurrentUser();
    if (!user || !timeZone || user.timeZone === timeZone) return;
    try {
        await http.patch('/users/me', { time_zone: timeZone }, { silent: true });
        updateStoredUser({ timeZone });
    } catch {
    }
}
