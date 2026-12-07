import http from './axiosInstance';
import { clearSession, getStoredUser, getToken, saveSession, updateStoredUser } from './session';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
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
        const { data } = await http.post('/auth/login', {
            identifier: credentials.identifier,
            password: credentials.password,
        });
        const response = data.data ?? data;
        const token = response.token ?? response.accessToken;
        const user = normalizeUser(response.user);
        saveSession(token, user);
        return { ...response, token, user };
    },
};

const api = USE_MOCK ? mockApi : realApi;

export const register = (payload) => api.register(payload);
export const login = (payload) => api.login(payload);

export async function logout() {
    clearSession();
}

export const isAuthenticated = () => Boolean(getToken());
export const getCurrentUser = () => {
    const user = getStoredUser();
    return user ? normalizeUser(user) : null;
};

export const updateRegion = (region) => {
    const user = getCurrentUser();
    if (!user) return null;
    const updated = updateStoredUser({ region });
    if (user.email) {
        localStorage.setItem(`chronos_region_${normalize(user.email)}`, region);
    }
    return updated ? normalizeUser(updated) : null;
};
