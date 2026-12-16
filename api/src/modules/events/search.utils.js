const { escapeRegExp } = require("../../utils/string");

const MIN_TEXT_QUERY_LENGTH = 3;

const toWordRegexes = q => q.split(/\s+/).filter(Boolean)
    .map(word => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(word)}`, "iu"));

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

const getSearchRank = (event, q) => {
    const words = toWordRegexes(q);
    if (words.every(word => word.test(event.title))) return 0;
    if (q.length < MIN_TEXT_QUERY_LENGTH) return -1;

    const texts = [event.title, event.description ?? "", event.location ?? ""];
    return words.every(word => texts.some(text => word.test(text))) ? 1 : -1;
};

const sortSearchResults = (items, q, now = new Date().toISOString()) => items
    .map(item => ({ item, rank: getSearchRank(item, q), isPast: item.end_at < now }))
    .sort((a, b) => a.rank - b.rank
        || a.isPast - b.isPast
        || a.item.start_at.localeCompare(b.item.start_at) * (a.isPast ? -1 : 1))
    .map(({ item }) => item);

module.exports = { buildSearchFilters, getSearchRank, sortSearchResults };
