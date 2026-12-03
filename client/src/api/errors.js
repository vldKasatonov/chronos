const FIELD_LABELS = {
    first_name: 'firstName',
    last_name: 'lastName',
    username: 'login',
    email: 'email',
    password: 'password',
    region: 'region',
};

function normalizeFieldErrors(errors) {
    if (!errors) return {};

    if (Array.isArray(errors)) {
        return errors.reduce((result, error) => {
            const field = error.path?.at?.(-1) ?? error.field;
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
    }

    return {
        message: typeof message === 'string' ? message : 'Something went wrong. Please try again.',
        fieldErrors: normalizeFieldErrors(data?.errors ?? data?.details),
        status: status ?? null,
    };
}
