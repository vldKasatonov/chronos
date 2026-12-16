import { describe, expect, it } from 'vitest';
import { planAttendeeChanges } from './events';

const people = (...names) => ({ category: 'arrangement', attendees: names.map((name) => ({ email: `${name}@example.com`, status: 'pending' })) });

describe('attendee changes', () => {
    it('finds who was added and removed in the form', () => {
        expect(planAttendeeChanges(people('old', 'gone'), people('old', 'gone'), people('old', 'new')))
            .toEqual({ added: ['new@example.com'], removed: ['gone@example.com'] });
    });

    it('keeps the people who joined or left while the form was open, also on a second try', () => {
        expect(planAttendeeChanges(people('left'), people('joined'), people('left'))).toEqual({ added: [], removed: [] });
        expect(planAttendeeChanges(people('gone'), people('new'), people('new'))).toEqual({ added: [], removed: [] });
    });

    it('changes nothing for reminders and tasks', () => {
        for (const category of ['task', 'reminder']) {
            expect(planAttendeeChanges(people('a'), people('a'), { ...people('b'), category }))
                .toEqual({ added: [], removed: [] });
        }
    });
});
