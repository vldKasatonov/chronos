import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';

export default function ProtectedRoute() {
    const { isAuthenticated, signedOut } = useAuth();
    const location = useLocation();

    if (!isAuthenticated) {
        // After "Sign out" there is nothing to come back to: the public main page opens.
        if (signedOut) return <Navigate to="/" replace />;
        return <Navigate to="/sign-in" replace state={{ from: location }} />;
    }

    return <Outlet />;
}