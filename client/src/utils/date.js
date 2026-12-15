// Weeks start on Monday (0 = Sunday, 1 = Monday, as in Date.getDay()).
export const WEEK_START = 1;

const monthYearFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const shortMonthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });

export const addDays = (date, amount) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);

export const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

export const toKey = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const startOfWeek = (date) => addDays(date, -((date.getDay() - WEEK_START + 7) % 7));

export const getWeekDays = (date) => {
    const start = startOfWeek(date);
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
};

export const getMonthWeeks = (date) => {
    const first = new Date(date.getFullYear(), date.getMonth(), 1);
    const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() - WEEK_START + 7) % 7;
    const weekCount = Math.ceil((offset + daysInMonth) / 7);
    const start = startOfWeek(first);

    return Array.from({ length: weekCount }, (_, week) =>
        Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day))
    );
};

export const getMonthMatrix = (date) => {
    const first = new Date(date.getFullYear(), date.getMonth(), 1);
    const start = startOfWeek(first);
    return Array.from({ length: 6 }, (_, week) =>
        Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day))
    );
};

export const getWeekRange = (date) => {
    const days = getWeekDays(date);
    return { start: days[0], end: days[6] };
};

export const getISOWeekNumber = (date) => {
    const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const day = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    return Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
};

export const getDaysLeft = (from, to) => {
    const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((end - start) / 86400000);
};

export const getWeekdayLabels = (weekday = 'short') => {
    const formatter = new Intl.DateTimeFormat('en-US', { weekday });
    return getWeekDays(new Date()).map((day) => formatter.format(day));
};

export function formatPeriodTitle(view, date) {
    if (view === 'year') {
        return String(date.getFullYear());
    }
    if (view === 'month') {
        return monthYearFormatter.format(date);
    }

    const days = getWeekDays(date);
    const first = days[0];
    const last = days[6];

    if (first.getMonth() === last.getMonth()) {
        return monthYearFormatter.format(first);
    }
    if (first.getFullYear() === last.getFullYear()) {
        return `${shortMonthFormatter.format(first)} \u2013 ${shortMonthFormatter.format(last)} ${last.getFullYear()}`;
    }
    return `${shortMonthFormatter.format(first)} ${first.getFullYear()} \u2013 ${shortMonthFormatter.format(last)} ${last.getFullYear()}`;
}

export function shiftDate(view, date, direction) {
    if (view === 'week') {
        return addDays(date, 7 * direction);
    }
    if (view === 'month') {
        return new Date(date.getFullYear(), date.getMonth() + direction, 1);
    }
    return new Date(date.getFullYear() + direction, date.getMonth(), 1);
}

export function getVisibleRange(view, date) {
    if (view === 'week') {
        const { start, end } = getWeekRange(date);
        return { from: start, to: end };
    }
    if (view === 'month') {
        const weeks = getMonthWeeks(date);
        return {
            from: weeks[0][0],
            to: weeks[weeks.length - 1][6],
        };
    }
    return {
        from: new Date(date.getFullYear(), 0, 1),
        to: new Date(date.getFullYear(), 11, 31),
    };
}
