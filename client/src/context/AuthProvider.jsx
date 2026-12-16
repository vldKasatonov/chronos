import { useEffect, useMemo, useRef, useState } from 'react';
import { getCurrentUser, isAuthenticated, logout } from '../api/auth';
import { AUTH_CHANGE_EVENT } from '../api/session';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
    const [session, setSession] = useState(() => ({
        isAuthenticated: isAuthenticated(),
        user: getCurrentUser(),
        signedOut: false,
    }));
    const signingOutRef = useRef(false);

    useEffect(() => {
        const syncSession = () => {
            setSession({
                isAuthenticated: isAuthenticated(),
                user: getCurrentUser(),
                // The user left on their own; false when the session has expired.
                signedOut: signingOutRef.current && !isAuthenticated(),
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
        logout: async () => {
            signingOutRef.current = true;
            try {
                await logout();
            } finally {
                signingOutRef.current = false;
            }
        },
    }), [session]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
