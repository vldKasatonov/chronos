import Avatar from './Avatar';
import './Person.css';

export default function Person({ name = '', email = '', avatar, note = '', isYou = false }) {
    const details = note || (name ? email : '');
    return (
        <span className="person">
            <Avatar className="person-avatar" avatar={avatar} name={name || email} />
            <span className="person-text">
                <span>{name || email}{isYou && ' (you)'}</span>
                {details && <small>{details}</small>}
            </span>
        </span>
    );
}
