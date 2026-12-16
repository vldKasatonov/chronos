import { describe, expect, it } from 'vitest';
import { isOnlineLink, normalizeOnlineLink } from './onlineLink';

describe('online links', () => {
    it('completes a link typed without https', () => {
        expect(normalizeOnlineLink(' meet.google.com/abc-defg ')).toBe('https://meet.google.com/abc-defg');
        expect(normalizeOnlineLink('https://zoom.us/j/1?pwd=a')).toBe('https://zoom.us/j/1?pwd=a');
    });

    it('rejects what is not a web address', () => {
        expect(['', 'Room 1', 'zoom', 'https://', 'javascript:alert(1)', 'ftp://example.com', 'a b.com']
            .map(normalizeOnlineLink)).toEqual(Array(7).fill(null));
    });

    it('tells a saved link from a place', () => {
        expect(isOnlineLink('https://zoom.us/j/1')).toBe(true);
        expect(['', null, 'Room 1.2', 'zoom.us/j/1', 'javascript://example.com/%0Aalert(1)'].map(isOnlineLink))
            .toEqual([false, false, false, false, false]);
    });
});
