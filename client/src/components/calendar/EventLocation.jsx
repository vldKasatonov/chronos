import { isOnlineLink } from '../../utils/onlineLink';
import './EventLocation.css';

// The place of an event, or a link to open when the arrangement is online.
export default function EventLocation({ location }) {
    if (!isOnlineLink(location)) return location;
    return (
        <a className="event-location-link" href={location.trim()} title={location.trim()}
            target="_blank" rel="noopener noreferrer">
            {location.trim().replace(/^https?:\/\//i, '')}
        </a>
    );
}
