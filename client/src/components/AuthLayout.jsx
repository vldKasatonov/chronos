import BackToHome from './BackToHome';
import FloatingDots from './FloatingDots';
import './AuthLayout.css';

export default function AuthLayout({ title, children, footer }) {
    return (
        <main className="auth-page">
            <FloatingDots />
            <nav className="auth-back" aria-label="Site">
                <BackToHome />
            </nav>
            <div className="auth-card">
                <h1 className="auth-title">{title}</h1>
                {children}
                {footer && <p className="auth-footer">{footer}</p>}
            </div>
        </main>
    );
}