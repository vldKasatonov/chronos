import { Link } from 'react-router-dom';
import './BackToHome.css';

export default function BackToHome() {
    return (
        <Link to="/" className="back-to-home">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
            </svg>
            Back to home
        </Link>
    );
}
