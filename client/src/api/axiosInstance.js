import axios from 'axios';
import { clearSession, getToken } from './session';
import { notifyApiError } from './errors';

const instance = axios.create({
    baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, ''),
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
    },
});

instance.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

instance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && getToken()) {
            clearSession();
        }
        const requestPath = error.config?.url ?? '';
        const isAuthFormRequest = /\/auth\/(?:login|sign-up|register)(?:[?#]|$)/i.test(requestPath);
        if (!isAuthFormRequest) notifyApiError(error);
        return Promise.reject(error);
    }
);

export default instance;