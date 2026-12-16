import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CalendarInfoContent } from './CalendarInfo';
import Sidebar from './Sidebar';

const main = { id: '1', name: 'My calendar', type: 'main', role: 'owner', fixed: true, canBeHidden: false };
const holidays = { id: '2', name: 'National holidays', type: 'holidays', role: 'subscriber', fixed: true, region: 'UA', description: 'National holidays: Ukraine' };
const own = { id: '3', name: 'Work', description: 'Work tasks', type: 'custom', role: 'owner', canBeDeleted: true };
const shared = { id: '4', name: 'Study Group', type: 'custom', role: 'editor' };
const details = {
    members: [
        { userId: 'u1', name: 'Ann Lee', email: 'ann@example.test', role: 'owner' },
        { userId: 'u2', name: 'Bob Ray', email: 'bob@example.test', role: 'editor' },
    ],
    pendingInvites: [{ email: 'new@example.test', role: 'viewer' }],
};

const renderInfo = (calendar, props = {}) => renderToStaticMarkup(
    <CalendarInfoContent calendar={calendar} details={details} currentUserId="u1" {...props} />
);

describe('Sidebar calendars', () => {
    it('shows only the checkbox, the color and the name in a row', () => {
        const markup = renderToStaticMarkup(<Sidebar calendars={[main, holidays, own, shared]} />);
        expect(markup).toContain('Work');
        expect(markup).toContain('aria-label="Show Study Group"');
        expect(markup.match(/disabled=""/g)).toHaveLength(1);
        expect(markup).not.toContain('title=');
        for (const text of ['Owner', 'Editor', 'read-only', 'Work tasks', 'Delete', 'Leave']) {
            expect(markup).not.toContain(text);
        }
    });
});

describe('Sidebar categories', () => {
    const renderCategories = (categoryVisibility) =>
        renderToStaticMarkup(<Sidebar categoryVisibility={categoryVisibility} />);

    it('locks only the last shown category', () => {
        const markup = renderCategories({ arrangement: false, reminder: true, task: false });
        expect(markup.match(/disabled=""/g)).toHaveLength(1);
        expect(markup).toContain('At least one category is always visible');
    });

    it('locks nothing while several categories are shown', () => {
        expect(renderCategories({ arrangement: false, reminder: true, task: true })).not.toContain('disabled=""');
    });
});

describe('CalendarInfo', () => {
    it('shows the owner the participants, editing and deleting', () => {
        const markup = renderInfo(own);
        for (const text of ['Work tasks', 'Ann Lee (you)', 'bob@example.test', 'new@example.test', '>Edit<', '>Delete<']) {
            expect(markup).toContain(text);
        }
        expect(markup).toContain('Participants</button>');
        expect(markup).not.toContain('>Leave<');
        expect(markup).not.toContain('Your role');
    });

    it('puts the current user first and sorts the others by role', () => {
        const member = (userId, role) => ({ userId, name: `${userId}-name`, role });
        const members = [member('viewer', 'viewer'), member('editor', 'editor'), member('owner', 'owner'), member('me', 'viewer')];
        const order = (currentUserId) => [...renderInfo(shared, {
            currentUserId, details: { members, pendingInvites: [] },
        }).matchAll(/(\w+)-name/g)].map(([, id]) => id);

        expect(order('me')).toEqual(['me', 'owner', 'editor', 'viewer']);
        expect(order('editor')).toEqual(['editor', 'owner', 'viewer', 'me']);
        expect(order('owner')).toEqual(['owner', 'editor', 'viewer', 'me']);
    });

    it('lets a member only leave a shared calendar', () => {
        const markup = renderInfo(shared, { currentUserId: 'u2' });
        expect(markup).not.toContain('Your role');
        expect(markup).toContain('>Leave<');
        expect(markup).not.toContain('Participants</button>');
        expect(markup).not.toContain('>Edit<');
        expect(markup).not.toContain('>Delete<');
    });

    it('waits for the participants', () => {
        expect(renderInfo(own, { details: null })).toContain('Loading...');
    });

    it('lets the owner edit the main calendar but not delete it', () => {
        const markup = renderInfo(main);
        for (const text of ['Participants', '>Edit<']) expect(markup).toContain(text);
        for (const text of ['always visible', '<dt>Type</dt>', '>Delete<', '>Leave<']) expect(markup).not.toContain(text);
    });

    it('has only the color to edit for holidays', () => {
        const markup = renderInfo(holidays, { details: null });
        expect(markup).toContain('<dt>Country</dt><dd>Ukraine</dd>');
        expect(markup.match(/National holidays/g)).toHaveLength(1);
        expect(markup).toContain('>Edit<');
        for (const text of ['Participants', '>Delete<', '>Leave<']) expect(markup).not.toContain(text);
    });
});
