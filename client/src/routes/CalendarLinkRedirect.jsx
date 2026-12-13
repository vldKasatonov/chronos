import { Navigate, useLocation } from 'react-router-dom';

// Emails and push messages of the API link to /calendar?event=<id>; the calendar itself lives at "/".
export default function CalendarLinkRedirect() {
    const { search } = useLocation();
    return <Navigate to={`/${search}`} replace />;
}
