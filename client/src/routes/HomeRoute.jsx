import { useAuth } from '../context/AuthContext.js';
import Calendar from '../pages/Calendar';
import Home from '../pages/Home';

export default function HomeRoute() {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Calendar /> : <Home />;
}
