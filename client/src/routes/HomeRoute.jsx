import { useAuth } from '../context/AuthContext.js';
import Calendar from '../pages/Calendar';
import Home from '../pages/Home';

// "/" is the calendar for a signed-in user and the public main page for a guest.
export default function HomeRoute() {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Calendar /> : <Home />;
}
