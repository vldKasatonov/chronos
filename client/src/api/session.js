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

export function hasSession() {
    return Boolean(getToken());
}
