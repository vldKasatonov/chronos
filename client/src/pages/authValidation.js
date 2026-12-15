const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const USERNAME_REGEX = /^[a-z0-9_]{5,32}$/i;
const NAME_REGEX = /^[A-Za-z]{1,32}$/;

const usernameError = (login) =>
    (USERNAME_REGEX.test(login.trim()) ? undefined : 'Use 5–32 letters, numbers, or underscores.');

export function validateProfile({ login }) {
    const error = usernameError(login);
    return error ? { login: error } : {};
}

export function validateLogin(formData) {
    const errors = {};
    if (!formData.identifier.trim()) {
        errors.identifier = 'Username or email is required';
    }
    if (!formData.password) {
        errors.password = 'Password is required';
    }
    return errors;
}

export function validateVerification(formData) {
    const errors = {};
    if (!/^\d{6}$/.test(formData.otp.trim())) {
        errors.otp = 'Enter the 6-digit code from the email.';
    }
    return errors;
}

export function validateRegistration(formData) {
    const errors = {};
    if (!NAME_REGEX.test(formData.firstName.trim())) {
        errors.firstName = 'Use 1–32 English letters.';
    }
    if (!NAME_REGEX.test(formData.lastName.trim())) {
        errors.lastName = 'Use 1–32 English letters.';
    }
    const loginError = usernameError(formData.login);
    if (loginError) errors.login = loginError;
    if (!formData.email.trim()) {
        errors.email = 'Email is required.';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
        errors.email = 'Enter a valid email address.';
    }
    if (!formData.region) {
        errors.region = 'Please choose your country.';
    }
    if (formData.password.length < 8 || formData.password.length > 64 ||
        !/[A-Z]/.test(formData.password) || !/[a-z]/.test(formData.password) ||
        !/[0-9]/.test(formData.password)) {
        errors.password = 'Use 8–64 characters with uppercase, lowercase, and a number.';
    }
    if (!formData.confirmPassword) {
        errors.confirmPassword = 'Please confirm your password.';
    } else if (formData.password !== formData.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
}
