import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';

// After sign-in this redirect can run before the login page's own navigation,
// so it also goes back to the page that asked for sign-in (with its query, e.g. ?event=<id>).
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
