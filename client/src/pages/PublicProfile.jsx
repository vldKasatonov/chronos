import { useNavigate, useParams } from 'react-router-dom';
import FloatingDots from '../components/FloatingDots';
import './PublicProfile.css';

export default function PublicProfile() {
    const { login } = useParams();
    const navigate = useNavigate();

    return (
        <main className="public-profile-page">
            <FloatingDots count={40} />
            <button type="button" className="public-profile-back" onClick={() => navigate('/')}>
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="m15 6-6 6 6 6" />
                </svg>
                Calendar
            </button>
            <section className="public-profile-not-found" role="status">
                <h1>Public profiles aren’t available yet</h1>
                <p>
                    The account service doesn’t currently provide public profile or shared calendar
                    details for @{login}.
                </p>
                <button type="button" onClick={() => navigate('/')}>Back to calendar</button>
            </section>
        </main>
    );
}
