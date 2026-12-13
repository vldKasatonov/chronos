import http from './axiosInstance';
import { clearSession, getStoredUser, getToken, saveSession, updateStoredUser } from './session';

// The real API is the default; the local mock runs only with VITE_USE_MOCK=true.
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const USERS_KEY = 'chronos_users';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));
const normalize = (value) => String(value ?? '').trim().toLowerCase();

function createMockError(message, status, fieldErrors = {}) {
    return Object.assign(new Error(message), {
        response: { status, data: { message, errors: fieldErrors } },
    });
}

function readMockUsers() {
    try {
        return JSON.parse(localStorage.getItem(USERS_KEY)) ?? [];
    } catch {
        return [];
    }
}

function normalizeUser(user = {}) {
    const fullName = user.fullName
        ?? [user.first_name, user.last_name].filter(Boolean).join(' ')
        ?? '';
    const email = user.email ?? '';
    return {
        id: user.id ?? user._id,
        fullName,
        login: user.login ?? user.username ?? '',
        email,
        region: user.region ?? localStorage.getItem(`chronos_region_${normalize(email)}`) ?? 'UA',
    };
}

const mockApi = {
    async register({ firstName, lastName, login, email, password, region }) {
        await delay();
        const users = readMockUsers();
        if (users.some((user) => normalize(user.login) === normalize(login))) {
            throw createMockError('Username is already taken.', 409, { login: 'This username is already taken.' });
        }
        if (users.some((user) => normalize(user.email) === normalize(email))) {
            throw createMockError('Email is already registered.', 409, { email: 'This email is already registered.' });
        }

        const user = {
            id: `mock-${Date.now()}`,
            fullName: `${firstName} ${lastName}`,
            login,
            email,
            password,
            region,
        };
        localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
        return { id: user.id, fullName: user.fullName, login, email, region };
    },

    async login({ identifier, password }) {
        await delay();
        const user = readMockUsers().find((item) =>
            normalize(item.login) === normalize(identifier) ||
            normalize(item.email) === normalize(identifier)
        );
        if (!user || user.password !== password) {
            throw createMockError('Invalid username/email or password.', 401);
        }

        const publicUser = normalizeUser(user);
        const token = `mock-token-${user.id}`;
        saveSession(token, publicUser);
        return { token, user: publicUser };
    },

    async logout() {},

    async verifyEmail() {
        await delay();
    },

    async resendVerificationCode() {
        await delay();
    },

    async updateProfile() {
        await delay();
    },
};

const realApi = {
    async register({ firstName, lastName, login, email, password, region }) {
        const { data } = await http.post('/auth/sign-up', {
            first_name: firstName,
            last_name: lastName,
            username: login,
            email,
            password,
            region,
        });
        localStorage.setItem(`chronos_region_${normalize(email)}`, region);
        return data;
    },

    async login(credentials) {
        const { data } = await http.post('/auth/sign-in', {
            identifier: credentials.identifier,
            password: credentials.password,
        });
        const response = data.data ?? data;
        const token = response.token ?? response.accessToken;
        const user = normalizeUser(response.user);
        saveSession(token, user);
        return { ...response, token, user };
    },

    async logout() {
        // Revokes the refresh token and clears its cookie on the server.
        await http.post('/auth/sign-out');
    },

    async verifyEmail({ email, otp }) {
        const { data } = await http.post('/auth/verify-email', { email, otp });
        return data;
    },

    async resendVerificationCode(email) {
        await http.post('/auth/resend-otp', { email });
    },

    async updateProfile(updates) {
        const { data } = await http.patch('/users/me', updates);
        return data;
    },
};

const api = USE_MOCK ? mockApi : realApi;

export const register = (payload) => api.register(payload);
export const login = (payload) => api.login(payload);

export async function logout() {
    try {
        await api.logout();
    } catch {
        // The user is signed out locally even if the server can't be reached.
    } finally {
        clearSession();
    }
}

export const verifyEmail = (payload) => api.verifyEmail(payload);
export const resendVerificationCode = (email) => api.resendVerificationCode(email);

// The API answers 403 with this message when the account exists but the email is not confirmed yet.
export const isEmailNotVerifiedError = (error) =>
    error?.response?.status === 403 &&
    /not verified/i.test(error.response.data?.error ?? error.response.data?.message ?? '');

export const isAuthenticated = () => Boolean(getToken());
export const getCurrentUser = () => {
    const user = getStoredUser();
    return user ? normalizeUser(user) : null;
};

export const updateRegion = async (region) => {
    const user = getCurrentUser();
    if (!user) return null;
    await api.updateProfile({ region });
    const updated = updateStoredUser({ region });
    if (user.email) {
        localStorage.setItem(`chronos_region_${normalize(user.email)}`, region);
    }
    return updated ? normalizeUser(updated) : null;
};
