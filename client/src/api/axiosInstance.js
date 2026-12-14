import axios from 'axios';
import { clearSession, getToken, saveSession } from './session';
import { notifyApiError } from './errors';

const instance = axios.create({
    baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, ''),
    timeout: 15000,
    // The refresh token lives in an httpOnly cookie set by the API.
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Auth form requests show their errors inside the form, not as a toast.
const AUTH_FORM_PATH = /\/auth\/(?:sign-in|sign-up|verification|verify-email|resend-otp|forgot-password|reset-password)(?:[?#]|$)/i;
// A 401 from these must not start another refresh.
const NO_REFRESH_PATH = /\/auth\/(?:sign-in|sign-up|refresh|sign-out)(?:[?#]|$)/i;
// A 401 from these is about the email confirmation session, not the signed-in session.
const CONFIRMATION_PATH = /\/auth\/(?:verification|verify-email|resend-otp)(?:[?#]|$)/i;

let refreshPromise = null;

// One refresh at a time: parallel 401 responses wait for the same request.
export function refreshSession() {
    refreshPromise ??= instance.post('/auth/refresh')
        .then(({ data }) => {
            saveSession(data.accessToken, data.user);
            return data.accessToken;
        })
        .finally(() => {
            refreshPromise = null;
        });
    return refreshPromise;
}

instance.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

instance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config ?? {};
        const requestPath = config.url ?? '';

        if (CONFIRMATION_PATH.test(requestPath)) {
            // Handled by the confirmation page itself.
        } else if (error.response?.status === 401 && getToken() && !config._retried && !NO_REFRESH_PATH.test(requestPath)) {
            config._retried = true;
            try {
                const token = await refreshSession();
                config.headers.Authorization = `Bearer ${token}`;
                return instance(config);
            } catch {
                clearSession();
            }
        } else if (error.response?.status === 401 && getToken() && !/\/auth\/sign-out/i.test(requestPath)) {
            clearSession();
        }

        // Background requests (polling) pass { silent: true }: their failures are not shown as toasts.
        if (!config.silent && !AUTH_FORM_PATH.test(requestPath) && !/\/auth\/(?:refresh|sign-out)/i.test(requestPath)) {
            notifyApiError(error);
        }
        return Promise.reject(error);
    }
);

export default instance;
