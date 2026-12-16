import Avatar from './Avatar';
import './Person.css';

// A person with the picture. Without an account on the site there is only the email.
// Pass the email of a named person only where the reader already knows it.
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
