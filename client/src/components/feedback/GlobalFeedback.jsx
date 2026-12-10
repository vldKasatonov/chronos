import { useEffect, useState } from 'react';
import { API_ERROR_EVENT } from '../../api/errors';
import './GlobalFeedback.css';

export function NetworkStatus() {
    const [online, setOnline] = useState(() =>
        typeof navigator === 'undefined' || navigator.onLine
    );
    const [reconnected, setReconnected] = useState(false);

    useEffect(() => {
        let timeout;
        const handleOffline = () => {
            window.clearTimeout(timeout);
            setReconnected(false);
            setOnline(false);
        };
        const handleOnline = () => {
            setOnline(true);
            setReconnected(true);
            timeout = window.setTimeout(() => setReconnected(false), 3500);
        };
        window.addEventListener('offline', handleOffline);
        window.addEventListener('online', handleOnline);
        return () => {
            window.clearTimeout(timeout);
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('online', handleOnline);
        };
    }, []);

    if (!online) {
        return <div className="network-banner is-offline" role="alert">You&apos;re offline. Changes may not sync.</div>;
    }
    if (reconnected) {
        return <div className="network-banner is-online" role="status">You&apos;re back online.</div>;
    }
    return null;
}

export function ToastViewport() {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const handleApiError = (event) => {
            const id = `${Date.now()}-${Math.random()}`;
            const toast = { id, message: event.detail?.message ?? 'Something went wrong. Please try again.' };
            setToasts((current) => [...current.slice(-2), toast]);
            window.setTimeout(() => {
                setToasts((current) => current.filter((item) => item.id !== id));
            }, 5000);
        };
        window.addEventListener(API_ERROR_EVENT, handleApiError);
        return () => window.removeEventListener(API_ERROR_EVENT, handleApiError);
    }, []);

    if (toasts.length === 0) return null;

    return (
        <div className="toast-viewport" aria-live="assertive" aria-relevant="additions">
            {toasts.map((toast) => (
                <div className="api-toast" role="alert" key={toast.id}>
                    <span>{toast.message}</span>
                    <button type="button" aria-label="Dismiss notification"
                        onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}>
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
            ))}
        </div>
    );
}
