import { Link } from 'react-router-dom';
import FloatingDots from '../components/FloatingDots';
import './NotFound.css';

export default function NotFound() {
    return (
        <main className="not-found-page">
            <FloatingDots />
            <section className="not-found-card" aria-labelledby="not-found-title">
                <span className="not-found-code">404</span>
                <h1 id="not-found-title">Page not found</h1>
                <p>Check the address or return to the home page.</p>
                <Link to="/">Back to home</Link>
            </section>
        </main>
    );
}
