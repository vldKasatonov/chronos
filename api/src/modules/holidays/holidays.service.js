const createHttpError = require("http-errors");
const HolidayCache = require("./holiday-cache.model");
const { HOLIDAYS_CALENDAR_ID } = require("../calendars/calendar.constants");
const { createLogger } = require("../../utils/logger");

const logger = createLogger("holidays");

const API_URL = (process.env.HOLIDAYS_API_URL || "https://date.nager.at/api/v3").replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = Number(process.env.HOLIDAYS_API_TIMEOUT_MS) || 5000;
const HOLIDAYS_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const COUNTRIES_TTL_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Countries the service does not offer: they are left out of the list, refused on sign-up and profile update,
// and get no holidays.
const EXCLUDED_COUNTRIES = new Set(["RU", "BY"]);
const isExcluded = (code) => EXCLUDED_COUNTRIES.has(String(code).toUpperCase());

// Dependent territories and self-governing areas the holidays API lists next to countries.
// They are left out of the list so only sovereign countries can be picked; users who already have one keep its holidays.
const TERRITORIES = new Set([
    "AI", "AW", "AX", "BL", "BM", "BQ", "CC", "CK", "CW", "CX", "FK", "FO", "GF", "GG", "GI", "GL", "GP",
    "HK", "IM", "JE", "KY", "MF", "MO", "MP", "MQ", "MS", "NC", "NF", "NU", "PF", "PM", "PN", "PR", "RE",
    "SH", "SJ", "SX", "TC", "TK", "VG", "VI", "WF", "YT",
]);

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

class HolidaysService {
    #inFlight = new Map();
    #countries = { list: null, fetchedAt: 0 };

    /**
     * Holidays of one country for one year: [{ date: "2026-01-01", local_name, name }].
     * Order: fresh cache -> external API -> outdated cache -> empty list. Never throws because of the external API.
     */
    async getForYear(country, year) {
        const code = String(country).toUpperCase();
        if (isExcluded(code)) return [];
        const key = `${code}:${year}`;

        // Parallel requests for the same country and year wait for one upstream call.
        if (!this.#inFlight.has(key)) {
            const promise = this.#load(code, year).finally(() => this.#inFlight.delete(key));
            this.#inFlight.set(key, promise);
        }
        return this.#inFlight.get(key);
    }

    /**
     * Holidays as calendar events (same shape as events of the events module) intersecting [from, to).
     * The color is added by the caller: it is a setting of the user.
     */
    async getEventsInRange(country, from, to) {
        const years = [];
        for (let year = from.getUTCFullYear(); year <= new Date(to.getTime() - 1).getUTCFullYear(); year++) {
            years.push(year);
        }

        const lists = await Promise.all(years.map(year => this.getForYear(country, year)));
        return lists.flat()
            .map(holiday => this.#toEvent(country, holiday))
            .filter(event => event.start_at < to && event.end_at >= from);
    }

    async getCountries() {
        const isFresh = this.#countries.list && Date.now() - this.#countries.fetchedAt < COUNTRIES_TTL_MS;
        if (isFresh) return this.#countries.list;

        try {
            const data = await this.#request("/AvailableCountries");
            this.#countries = {
                list: data
                    .filter(({ countryCode }) => !isExcluded(countryCode) && !TERRITORIES.has(countryCode))
                    .map(({ countryCode, name }) => ({ code: countryCode, name })),
                fetchedAt: Date.now(),
            };
        } catch (err) {
            logger.warn({ err: err.message }, "failed to load the list of countries");
            if (!this.#countries.list) {
                throw createHttpError.BadGateway("Holidays service is temporarily unavailable");
            }
        }
        return this.#countries.list;
    }

    // true / false, or null when it is impossible to know (external API is down): then the country is accepted.
    async isSupportedCountry(code) {
        // Refused even when the external API is down.
        if (isExcluded(code)) return false;
        try {
            const countries = await this.getCountries();
            return countries.some(country => country.code === String(code).toUpperCase());
        } catch {
            return null;
        }
    }

    getCountryName(code) {
        try {
            return regionNames.of(String(code).toUpperCase()) || code;
        } catch {
            return code;
        }
    }

    async #load(code, year) {
        const cached = await HolidayCache.findOne({ country: code, year }).lean();
        if (cached && Date.now() - cached.fetched_at.getTime() < HOLIDAYS_TTL_MS) {
            return cached.holidays;
        }

        try {
            const data = await this.#request(`/PublicHolidays/${year}/${code}`);
            // Only nationwide public holidays: regional ones (counties) would be wrong for most people of the country.
            const holidays = (data ?? [])
                .filter(item => item.global && item.types?.includes("Public"))
                .map(item => ({ date: item.date, local_name: item.localName, name: item.name }));

            await HolidayCache.updateOne(
                { country: code, year },
                { holidays, fetched_at: new Date() },
                { upsert: true },
            );
            logger.info({ country: code, year, count: holidays.length }, "holidays loaded from the external API");
            return holidays;
        } catch (err) {
            logger.warn({ err: err.message, country: code, year, hasStaleCache: Boolean(cached) }, "failed to load holidays");
            return cached?.holidays ?? [];
        }
    }

    async #request(path) {
        const response = await fetch(`${API_URL}${path}`, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        // 204 / 404: the country is unknown for the API, there is just nothing to show.
        if (response.status === 204 || response.status === 404) return [];
        if (!response.ok) throw new Error(`Holidays API responded with ${response.status}`);
        return response.json();
    }

    #toEvent(country, holiday) {
        const start = new Date(`${holiday.date}T00:00:00.000Z`);
        const end = new Date(start.getTime() + DAY_MS - 1);
        const isSameName = holiday.local_name.trim().toLowerCase() === holiday.name.trim().toLowerCase();

        return {
            id: `holiday:${country}:${holiday.date}`,
            calendar_id: HOLIDAYS_CALENDAR_ID,
            // English like the rest of the site; the name in the language of the country is below it.
            title: holiday.name,
            // English-speaking countries have the same name twice.
            description: isSameName ? "" : holiday.local_name,
            category: "holiday",
            start_at: start,
            end_at: end,
            is_readonly: true,
            source: "holidays",
        };
    }
}

module.exports = new HolidaysService();
