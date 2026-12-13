const FIELD_LABELS = {
    first_name: 'firstName',
    last_name: 'lastName',
    username: 'login',
    email: 'email',
    password: 'password',
    region: 'region',
};
export const API_ERROR_EVENT = 'chronos:api-error';

function normalizeFieldErrors(errors) {
    if (!errors) return {};

    if (Array.isArray(errors)) {
        return errors.reduce((result, error) => {
            // ['attendees', 2] is about the attendees field: take the last name, not the index.
            const field = error.path?.findLast?.((part) => typeof part === 'string') ?? error.field;
            if (field && result[FIELD_LABELS[field] ?? field]) return result;
            if (field) result[FIELD_LABELS[field] ?? field] = error.message ?? 'Invalid value';
            return result;
        }, {});
    }

    if (typeof errors === 'object') {
        return Object.fromEntries(
            Object.entries(errors).map(([field, value]) => [
                FIELD_LABELS[field] ?? field,
                Array.isArray(value) ? value.join(' ') : String(value),
            ])
        );
    }

    return {};
}

export function normalizeApiError(error) {
    const status = error?.response?.status;
    const data = error?.response?.data;
    let message = data?.message ?? data?.error ?? error?.message;

    if (!error?.response) {
        message = error?.code === 'ECONNABORTED'
            ? 'The request timed out. Please try again.'
            : 'Could not connect to the server. Please try again.';
    } else if (status === 401 && !data?.message) {
        message = 'Invalid username/email or password.';
    } else if (status === 409 && !data?.message) {
        message = 'An account with these details already exists.';
    } else if (status === 422 && !data?.message) {
        message = 'Please check the information you entered.';
    } else if (status === 400 && !data?.message && !data?.error) {
        // A validation error of the API (zod issues): the first issue says more than "status code 400".
        const firstIssue = Array.isArray(data?.errors) ? data.errors[0]?.message : null;
        message = firstIssue ?? 'Please check the information you entered.';
    }

    return {
        message: typeof message === 'string' ? message : 'Something went wrong. Please try again.',
        fieldErrors: normalizeFieldErrors(data?.errors ?? data?.details),
        status: status ?? null,
    };
}

// Field errors of a failed request ({ title: 'Title is required' }), empty for other errors.
export function getFieldErrors(error) {
    return error?.response?.status === 400 ? normalizeApiError(error).fieldErrors : {};
}

export function getApiToastMessage(error) {
    const status = error?.response?.status;
    if (error?.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
    if (!error?.response) return 'Could not connect. Check your connection and try again.';
    if (status === 401 && !error?.response?.data?.message) {
        return 'Your session may have expired. Please sign in again.';
    }
    if (status === 403) return 'You don’t have permission to do that.';
    if (status === 404) return 'Requested information could not be found.';
    if (status === 429) return 'Too many requests. Try again shortly.';
    if (status >= 500) return 'Service unavailable. Please try again shortly.';

    const message = normalizeApiError(error).message;
    return message.length > 100 ? `${message.slice(0, 97).trimEnd()}…` : message;
}

export function notifyApiError(error) {
    if (error?.code === 'ERR_CANCELED') return;
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(API_ERROR_EVENT, {
        detail: { message: getApiToastMessage(error) },
    }));
}
