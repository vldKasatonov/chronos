import { Link } from 'react-router-dom';
import './NotFound.css';

export default function NotFound() {
    return (
        <main className="not-found-page">
            <section className="not-found-card" aria-labelledby="not-found-title">
                <span className="not-found-code">404</span>
                <h1 id="not-found-title">This page isn&apos;t on the calendar</h1>
                <p>The address may be outdated, or the page may have moved.</p>
                <Link to="/">Back to calendar</Link>
            </section>
        </main>
    );
}
