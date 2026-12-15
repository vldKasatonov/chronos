import { getCurrentUser } from './auth';
import { EVENT_CATEGORY_OPTIONS } from '../data/eventCategories';

// Which event categories are shown is a view setting of this browser, kept per user.
const CATEGORY_VISIBILITY_KEY = 'chronos_event_category_visibility';

const storageKey = () => {
    const user = getCurrentUser();
    const identity = user?.id ?? user?.email?.trim().toLowerCase() ?? 'anonymous';
    return `${CATEGORY_VISIBILITY_KEY}_${identity}`;
};

const readStored = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? {};
    } catch {
        return {};
    }
};

export const getCategoryVisibility = () => {
    const stored = readStored(storageKey());
    // At least one category is always shown: a saved "nothing" falls back to all of them.
    const nothingShown = EVENT_CATEGORY_OPTIONS.every(({ value }) => stored[value] === false);
    return Object.fromEntries(EVENT_CATEGORY_OPTIONS.map(({ value }) => [value, nothingShown || stored[value] !== false]));
};

export const setCategoryVisible = (category, visible) => {
    const key = storageKey();
    localStorage.setItem(key, JSON.stringify({ ...getCategoryVisibility(), [category]: visible }));
};
