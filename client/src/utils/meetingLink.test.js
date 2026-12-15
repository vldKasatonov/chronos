import { describe, expect, it } from 'vitest';
import { isMeetingLink, normalizeMeetingLink } from './meetingLink';

describe('meeting links', () => {
    it('completes a link typed without https', () => {
        expect(normalizeMeetingLink(' meet.google.com/abc-defg ')).toBe('https://meet.google.com/abc-defg');
        expect(normalizeMeetingLink('https://zoom.us/j/1?pwd=a')).toBe('https://zoom.us/j/1?pwd=a');
    });

    it('rejects what is not a web address', () => {
        expect(['', 'Room 1', 'zoom', 'https://', 'javascript:alert(1)', 'ftp://example.com', 'a b.com']
            .map(normalizeMeetingLink)).toEqual(Array(7).fill(null));
    });

    it('tells a saved link from a place', () => {
        expect(isMeetingLink('https://zoom.us/j/1')).toBe(true);
        expect(['', null, 'Room 1.2', 'zoom.us/j/1', 'javascript://example.com/%0Aalert(1)'].map(isMeetingLink))
            .toEqual([false, false, false, false, false]);
    });
});
