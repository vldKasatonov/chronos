import { Link } from 'react-router-dom';
import FloatingDots from './FloatingDots';
import './AuthLayout.css';

export default function AuthLayout({ title, children, footer }) {
    return (
        <main className="auth-page">
            <FloatingDots />
            <nav className="auth-back" aria-label="Site">
                <Link to="/" className="auth-back-link">
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="m15 18-6-6 6-6" />
                    </svg>
                    Back to home
                </Link>
            </nav>
            <div className="auth-card">
                <h1 className="auth-title">{title}</h1>
                {children}
                {footer && <p className="auth-footer">{footer}</p>}
            </div>
        </main>
    );
}