import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';

export default function GuestRoute() {
    const { isAuthenticated } = useAuth();
    const location = useLocation();
    if (isAuthenticated) {
        const from = location.state?.from;
        const destination = from?.pathname ? `${from.pathname}${from.search ?? ''}` : '/';
        return <Navigate to={destination} replace />;
    }

    return <Outlet />;
}
