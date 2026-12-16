import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';

export default function ProtectedRoute() {
    const { isAuthenticated, signedOut } = useAuth();
    const location = useLocation();

    if (!isAuthenticated) {
        if (signedOut) return <Navigate to="/" replace />;
        return <Navigate to="/sign-in" replace state={{ from: location }} />;
    }

    return <Outlet />;
}