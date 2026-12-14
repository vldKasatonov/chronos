// Lower case without accents, so "turk" finds "Türkiye".
export function normalizeSearchText(text) {
    return String(text ?? '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .trim();
}

// Options matching the query: label start and exact code first, then a word start, then anywhere in the label.
export function filterOptions(options, query) {
    const needle = normalizeSearchText(query);
    if (!needle) return options;

    const ranked = [];
    options.forEach((option, index) => {
        const label = normalizeSearchText(option.label);
        let rank;
        if (label.startsWith(needle) || normalizeSearchText(option.value) === needle) rank = 0;
        else if (label.split(/[\s,()-]+/).some((word) => word.startsWith(needle))) rank = 1;
        else if (label.includes(needle)) rank = 2;
        else return;
        ranked.push({ option, rank, index });
    });

    return ranked
        .sort((first, second) => first.rank - second.rank || first.index - second.index)
        .map(({ option }) => option);
}
