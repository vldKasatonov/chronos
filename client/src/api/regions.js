import http from './axiosInstance';

// Shown until the API answers, and when it can't be reached.
export const FALLBACK_REGIONS = [
    { value: 'CA', label: 'Canada' },
    { value: 'FR', label: 'France' },
    { value: 'DE', label: 'Germany' },
    { value: 'PL', label: 'Poland' },
    { value: 'UA', label: 'Ukraine' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'US', label: 'United States' },
];

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

let regionsPromise = null;

export function toRegionOptions(countries) {
    if (!Array.isArray(countries)) return [];
    return countries
        .filter((country) => /^[A-Z]{2}$/.test(country?.code ?? ''))
        .map((country) => ({ value: country.code, label: country.name || country.code }))
        .sort((first, second) => first.label.localeCompare(second.label));
}

// Countries with national holidays, loaded once per page load.
export function fetchRegions() {
    if (USE_MOCK) return Promise.resolve(FALLBACK_REGIONS);
    regionsPromise ??= http.get('/holidays/countries')
        .then(({ data }) => {
            const options = toRegionOptions(data);
            return options.length ? options : FALLBACK_REGIONS;
        })
        .catch(() => {
            regionsPromise = null;
            return FALLBACK_REGIONS;
        });
    return regionsPromise;
}

// Keeps the selected region in the list even if the API doesn't know it.
export function withRegion(options, region) {
    if (!region || options.some((option) => option.value === region)) return options;
    return [{ value: region, label: region }, ...options];
}
