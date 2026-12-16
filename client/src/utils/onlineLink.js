export function normalizeOnlineLink(text) {
    const value = String(text ?? '').trim();
    if (!value || /\s/.test(value)) return null;
    const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`;
    try {
        const url = new URL(candidate);
        const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
        return isWeb && /^[^.]+(\.[^.]+)+$/.test(url.hostname) ? candidate : null;
    } catch {
        return null;
    }
}

export const isOnlineLink = (location) =>
    /^https?:\/\//i.test(String(location ?? '').trim()) && normalizeOnlineLink(location) !== null;
