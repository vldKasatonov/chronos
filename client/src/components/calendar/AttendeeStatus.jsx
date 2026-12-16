import './AttendeeStatus.css';

const STATUSES = ['accepted', 'declined', 'pending'];

export default function AttendeeStatus({ status }) {
    const name = STATUSES.includes(status) ? status : 'pending';
    return <span className={`attendee-status is-${name}`}>{name}</span>;
}
