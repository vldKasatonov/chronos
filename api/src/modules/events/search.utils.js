const { escapeRegExp } = require("../../utils/string");

// One or two letters start too many words of a description, so they are looked for in titles only.
const MIN_TEXT_QUERY_LENGTH = 3;

// Every typed word has to start some word: "pl" finds "Sprint planning", but not "Apple".
const toWordRegexes = q => q.split(/\s+/).filter(Boolean)
    .map(word => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(word)}`, "iu"));

/**
 * What to look for, from the best matches to the weaker ones: first the title,
 * then the title, the description and the location together. The groups have no common events.
 */
const buildSearchFilters = q => {
    const words = toWordRegexes(q);
    const inTitle = { $and: words.map(title => ({ title })) };
    if (q.length < MIN_TEXT_QUERY_LENGTH) return [inTitle];

    const inText = {
        $and: words.map(word => ({ $or: [{ title: word }, { description: word }, { location: word }] })),
        $nor: [inTitle],
    };
    return [inTitle, inText];
};

// The same rules for events that are not in the database. 0 - the title, 1 - other fields, -1 - no match.
const getSearchRank = (event, q) => {
    const words = toWordRegexes(q);
    if (words.every(word => word.test(event.title))) return 0;
    if (q.length < MIN_TEXT_QUERY_LENGTH) return -1;

    const texts = [event.title, event.description ?? "", event.location ?? ""];
    return words.every(word => texts.some(text => word.test(text))) ? 1 : -1;
};

// Title matches first; among equal ones the coming events from the nearest, then the past from the latest.
const sortSearchResults = (items, q, now = new Date().toISOString()) => items
    .map(item => ({ item, rank: getSearchRank(item, q), isPast: item.end_at < now }))
    .sort((a, b) => a.rank - b.rank
        || a.isPast - b.isPast
        || a.item.start_at.localeCompare(b.item.start_at) * (a.isPast ? -1 : 1))
    .map(({ item }) => item);

module.exports = { buildSearchFilters, getSearchRank, sortSearchResults };
