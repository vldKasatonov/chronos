// The API keeps one location: a web address means an online arrangement, any other text is a place.

// Typed link -> a full http(s) address, or null. "meet.google.com/abc" gets https://.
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

// Only full web addresses count, so a saved "Room 1.2" stays a place and other schemes never become a link.
export const isOnlineLink = (location) =>
    /^https?:\/\//i.test(String(location ?? '').trim()) && normalizeOnlineLink(location) !== null;
