export const TOKEN_KEY = 'chronos_token';
export const USER_KEY = 'chronos_user';
export const AUTH_CHANGE_EVENT = 'chronos:auth-change';

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
    try {
        return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
        return null;
    }
}

function notifyAuthChange() {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT));
}

export function saveSession(token, user) {
    if (!token) {
        throw new Error('Authentication response did not include a token.');
    }
    localStorage.setItem(TOKEN_KEY, token);
    if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    notifyAuthChange();
}

export function updateStoredUser(updates) {
    const user = getStoredUser();
    if (!user) return null;
    const updated = { ...user, ...updates };
    localStorage.setItem(USER_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT));
    return updated;
}

export function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    notifyAuthChange();
}

// Data of the former local-only version (mock users, calendars, events, invitations).
// Everything lives on the server now, so these keys are only left over in old browsers.
const LEGACY_KEYS = [
    'chronos_users',
    'chronos_profile_overrides',
    'chronos_calendars',
    'chronos_events',
    'chronos_calendar_visibility',
    'chronos_calendar_invitations',
    'chronos_event_invitations',
    'chronos_notifications',
];
const LEGACY_PREFIXES = ['chronos_region_'];

export function removeLegacyStorage(storage = globalThis.localStorage) {
    if (!storage) return;
    try {
        const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
        for (const key of keys) {
            if (LEGACY_KEYS.includes(key) || LEGACY_PREFIXES.some((prefix) => key?.startsWith(prefix))) {
                storage.removeItem(key);
            }
        }
    } catch {
        // Storage can be unavailable (private mode); there is nothing to clean then.
    }
}

export function hasSession() {
    return Boolean(getToken());
}
