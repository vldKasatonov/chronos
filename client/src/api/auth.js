import http from './axiosInstance';
import { clearSession, getStoredUser, getToken, saveSession, updateStoredUser } from './session';

const DEFAULT_REGION = 'UA';

// The API user (snake_case) and the stored session user share one shape in the UI.
function normalizeUser(user = {}) {
    const fullName = user.fullName
        ?? ([user.first_name, user.last_name].filter(Boolean).join(' ') || '');
    return {
        id: user.id ?? user._id,
        fullName,
        login: user.login ?? user.username ?? '',
        email: user.email ?? '',
        region: user.region ?? DEFAULT_REGION,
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
        // Revokes the refresh token and clears its cookie on the server.
        await http.post('/auth/sign-out');
    } catch {
        // The user is signed out locally even if the server can't be reached.
    } finally {
        clearSession();
    }
}

// The account being confirmed is known to the API from an httpOnly cookie set on sign-up or sign-in,
// so none of these sends the email. A 401 means that confirmation session is over.

/** { email, resend_in: seconds until a new code may be sent } */
export async function getVerificationStatus() {
    const { data } = await http.get('/auth/verification');
    return data;
}

export async function verifyEmail(otp) {
    const { data } = await http.post('/auth/verify-email', { otp });
    return data;
}

/** { sent, resend_in } */
export async function resendVerificationCode() {
    const { data } = await http.post('/auth/resend-otp');
    return data;
}

// The API answers 403 with this message when the account exists but the email is not confirmed yet.
export const isEmailNotVerifiedError = (error) =>
    error?.response?.status === 403 &&
    /not verified/i.test(error.response.data?.error ?? error.response.data?.message ?? '');

export const isAuthenticated = () => Boolean(getToken());
export const getCurrentUser = () => {
    const user = getStoredUser();
    return user ? normalizeUser(user) : null;
};

export async function updateRegion(region) {
    if (!getCurrentUser()) return null;
    await http.patch('/users/me', { region });
    const updated = updateStoredUser({ region });
    return updated ? normalizeUser(updated) : null;
}
