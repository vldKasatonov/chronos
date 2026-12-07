const REGION_LABELS = {
    UA: 'Ukraine',
    US: 'United States',
    GB: 'United Kingdom',
    CA: 'Canada',
    PL: 'Poland',
    DE: 'Germany',
    FR: 'France',
};

function orthodoxEaster(year) {
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const monthDay = d + e + 114;
    const month = Math.floor(monthDay / 31);
    const day = (monthDay % 31) + 1;
    const date = new Date(Date.UTC(year, month - 1, day));
    date.setUTCDate(date.getUTCDate() + 13);
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function getNationalHolidayEvents(region = 'UA') {
    const easter = region === 'UA'
        ? orthodoxEaster(new Date().getFullYear())
        : `${new Date().getFullYear()}-04-05`;

    const base = [
        { id: `holiday-${region}-new-year`, title: 'New Year', date: `${new Date().getFullYear()}-01-01`, color: 'sand' },
        { id: `holiday-${region}-easter`, title: 'Easter', date: easter, color: 'lime' },
    ];

    if (region === 'UA') {
        base.push(
            { id: 'holiday-UA-women', title: "Women's Day", date: `${new Date().getFullYear()}-03-08`, color: 'purple' },
            { id: 'holiday-UA-independence', title: 'Independence Day', date: `${new Date().getFullYear()}-08-24`, color: 'blue' },
            { id: 'holiday-UA-christmas', title: 'Christmas', date: `${new Date().getFullYear()}-12-25`, color: 'red' }
        );
    } else if (region === 'US') {
        base.push(
            { id: 'holiday-US-independence', title: 'Independence Day', date: `${new Date().getFullYear()}-07-04`, color: 'blue' },
            { id: 'holiday-US-thanksgiving', title: 'Thanksgiving', date: `${new Date().getFullYear()}-11-26`, color: 'orange' }
        );
    } else if (region === 'GB') {
        base.push({ id: 'holiday-GB-boxing', title: 'Boxing Day', date: `${new Date().getFullYear()}-12-26`, color: 'red' });
    } else if (region === 'CA') {
        base.push({ id: 'holiday-CA-canada', title: 'Canada Day', date: `${new Date().getFullYear()}-07-01`, color: 'red' });
    } else if (region === 'PL') {
        base.push({ id: 'holiday-PL-independence', title: 'Independence Day', date: `${new Date().getFullYear()}-11-11`, color: 'red' });
    } else if (region === 'DE') {
        base.push({ id: 'holiday-DE-unity', title: 'German Unity Day', date: `${new Date().getFullYear()}-10-03`, color: 'sand' });
    } else if (region === 'FR') {
        base.push({ id: 'holiday-FR-bastille', title: 'Bastille Day', date: `${new Date().getFullYear()}-07-14`, color: 'blue' });
    }

    return base.map((event) => ({
        ...event,
        calendarId: 'holidays',
        readonly: true,
        description: `${REGION_LABELS[region] ?? region} national holiday`,
    }));
}
