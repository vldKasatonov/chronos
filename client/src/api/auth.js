import http from './axiosInstance';
import { clearSession, getStoredUser, getToken, saveSession, updateStoredUser } from './session';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const USERS_KEY = 'chronos_users';
const PROFILE_OVERRIDES_KEY = 'chronos_profile_overrides';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));
const normalize = (value) => String(value ?? '').trim().toLowerCase();
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const USERNAME_REGEX = /^[a-z0-9_]{5,32}$/i;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;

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

function readProfileOverrides() {
    try {
        return JSON.parse(localStorage.getItem(PROFILE_OVERRIDES_KEY)) ?? {};
    } catch {
        return {};
    }
}

function normalizeUser(user = {}, profileOverrides = readProfileOverrides()) {
    const baseFullName = user.fullName
        ?? [user.first_name, user.last_name].filter(Boolean).join(' ')
        ?? '';
    const email = user.email ?? '';
    const profile = profileOverrides[normalize(email)] ?? {};
    return {
        id: user.id ?? user._id,
        fullName: profile.fullName ?? baseFullName,
        login: profile.login ?? user.login ?? user.username ?? '',
        email: profile.email ?? email,
        region: profile.region
            ?? user.region
            ?? localStorage.getItem(`chronos_region_${normalize(email)}`)
            ?? 'UA',
        avatar: profile.avatar ?? user.avatar ?? '',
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

export const getPublicUserProfiles = (identifiers) => {
    if (!Array.isArray(identifiers) || identifiers.length === 0) return [];
    const profileOverrides = readProfileOverrides();
    const candidates = [...readMockUsers(), getCurrentUser()].filter(Boolean);
    const profiles = candidates.map((candidate) => {
        const user = normalizeUser(candidate, profileOverrides);
        return {
            id: user.id,
            fullName: user.fullName,
            login: user.login,
            email: user.email,
            avatar: user.avatar,
        };
    });

    return identifiers.map((identifier) => {
        const lookup = normalize(identifier);
        if (!lookup) return null;
        const index = profiles.findIndex((profile) =>
            String(profile.id ?? '') === String(identifier) ||
            normalize(profile.login) === lookup ||
            normalize(profile.email) === lookup
        );
        return index === -1 ? null : profiles[index];
    });
};

export const getPublicUserProfile = (identifier) =>
    getPublicUserProfiles([identifier])[0] ?? null;

export const updateRegion = (region) => {
    const user = getCurrentUser();
    if (!user) return null;
    return updateProfile({ fullName: user.fullName, region });
};

export const updateProfile = ({
    avatar,
    currentPassword,
    email,
    fullName,
    login,
    newPassword,
    region,
}) => {
    const user = getCurrentUser();
    if (!user) return null;

    const previousEmail = normalize(user.email);
    const normalizedEmail = email === undefined ? previousEmail : normalize(email);
    const normalizedLogin = login === undefined ? user.login : normalize(login);
    const users = USE_MOCK ? readMockUsers() : [];
    const storedUser = USE_MOCK
        ? users.find((item) => item.id === user.id || normalize(item.email) === previousEmail)
        : null;
    const changingCredentials = normalizedEmail !== previousEmail ||
        normalizedLogin !== normalize(user.login) ||
        Boolean(newPassword);

    if (fullName !== undefined && !fullName.trim()) {
        throw new Error('Display name is required.');
    }
    if (login !== undefined && !USERNAME_REGEX.test(normalizedLogin)) {
        throw new Error('Username must be 5–32 letters, numbers, or underscores.');
    }
    if (email !== undefined && !EMAIL_REGEX.test(normalizedEmail)) {
        throw new Error('Enter a valid email address.');
    }
    if (newPassword && !PASSWORD_REGEX.test(newPassword)) {
        throw new Error('Use 8–64 characters with uppercase, lowercase, and a number.');
    }
    if (changingCredentials && !USE_MOCK) {
        throw new Error('Changing sign-in details requires the authentication service.');
    }
    if (changingCredentials && !storedUser) {
        throw new Error('Account details could not be verified. Please sign in again.');
    }
    if (changingCredentials && storedUser.password !== currentPassword) {
        throw new Error('Enter your current password to change sign-in details.');
    }

    const duplicateUser = users.find((item) =>
        item.id !== user.id && (
            normalize(item.login) === normalizedLogin ||
            normalize(item.email) === normalizedEmail
        )
    );
    if (duplicateUser && normalize(duplicateUser.login) === normalizedLogin) {
        throw new Error('That username is already in use.');
    }
    if (duplicateUser && normalize(duplicateUser.email) === normalizedEmail) {
        throw new Error('That email address is already in use.');
    }

    const profile = {
        ...(previousEmail ? readProfileOverrides()[previousEmail] : {}),
        ...(fullName !== undefined ? { fullName: fullName.trim() } : {}),
        ...(login !== undefined ? { login: normalizedLogin } : {}),
        ...(email !== undefined ? { email: normalizedEmail } : {}),
        ...(region !== undefined ? { region } : {}),
        ...(avatar !== undefined ? { avatar } : {}),
    };

    if (normalizedEmail) {
        const overrides = readProfileOverrides();
        if (previousEmail && previousEmail !== normalizedEmail) {
            delete overrides[previousEmail];
        }
        const profileOverride = { ...profile };
        if (USE_MOCK) delete profileOverride.avatar;
        localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify({
            ...overrides,
            [normalizedEmail]: profileOverride,
        }));
        if (previousEmail && previousEmail !== normalizedEmail) {
            const previousRegion = localStorage.getItem(`chronos_region_${previousEmail}`);
            if (previousRegion) localStorage.setItem(`chronos_region_${normalizedEmail}`, previousRegion);
            localStorage.removeItem(`chronos_region_${previousEmail}`);
        }
        if (region !== undefined) {
            localStorage.setItem(`chronos_region_${normalizedEmail}`, region);
        }
    }

    let updatedUsers = users;
    if (USE_MOCK) {
        updatedUsers = users.map((item) => {
            const matchesUser = (user.id && item.id === user.id) ||
                (previousEmail && normalize(item.email) === previousEmail);
            if (!matchesUser) return item;
            return {
                ...item,
                ...profile,
                ...(newPassword ? { password: newPassword } : {}),
            };
        });
        localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
    }

    const updated = updateStoredUser(profile);
    if (!updated) return null;
    return normalizeUser(updated);
};
