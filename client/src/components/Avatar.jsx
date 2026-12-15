import { AVATARS } from '../data/avatars';

// The chosen picture, or the first letter of the name for accounts without one.
// It is decorative: the name is always written next to it or in the label of its button.
export default function Avatar({ avatar, name = '', className }) {
    const picture = AVATARS.find((item) => item.id === avatar);
    if (picture) return <img className={className} src={picture.src} alt="" />;
    return (
        <span className={className} aria-hidden="true">
            {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
    );
}
