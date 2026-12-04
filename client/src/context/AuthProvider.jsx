import { useEffect, useMemo, useState } from 'react';
import { getCurrentUser, isAuthenticated, logout } from '../api/auth';
import { AUTH_CHANGE_EVENT } from '../api/session';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
    const [session, setSession] = useState(() => ({
        isAuthenticated: isAuthenticated(),
        user: getCurrentUser(),
    }));

    useEffect(() => {
        const syncSession = () => {
            setSession({
                isAuthenticated: isAuthenticated(),
                user: getCurrentUser(),
            });
        };
        window.addEventListener(AUTH_CHANGE_EVENT, syncSession);
        window.addEventListener('storage', syncSession);
        return () => {
            window.removeEventListener(AUTH_CHANGE_EVENT, syncSession);
            window.removeEventListener('storage', syncSession);
        };
    }, []);

    const value = useMemo(() => ({
        ...session,
        logout,
    }), [session]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
