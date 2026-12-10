import { Component } from 'react';
import './ErrorBoundary.css';

export default class ErrorBoundary extends Component {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        console.error('Application render error:', error, info.componentStack);
    }

    render() {
        if (this.state.hasError) {
            return (
                <main className="error-boundary-page" role="alert">
                    <div className="error-boundary-card">
                        <span className="error-boundary-code">Something went wrong</span>
                        <h1>We couldn&apos;t load this page</h1>
                        <p>Try reloading. Your calendar data is safe.</p>
                        <button type="button" onClick={() => window.location.reload()}>
                            Reload page
                        </button>
                    </div>
                </main>
            );
        }

        return this.props.children;
    }
}
