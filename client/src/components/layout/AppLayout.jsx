import { useEffect, useState } from 'react';
import FloatingDots from '../FloatingDots';
import Sidebar from './Sidebar';
import Header from './Header';
import './AppLayout.css';

export default function AppLayout({ headerProps, children, sidebarProps }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const closeSidebar = () => setIsSidebarOpen(false);

    useEffect(() => {
        if (!isSidebarOpen) return undefined;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsSidebarOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isSidebarOpen]);

    return (
        <div className="app-layout">
            <FloatingDots count={15} />

            <Sidebar {...sidebarProps} isOpen={isSidebarOpen} onClose={closeSidebar} />
            {isSidebarOpen && (
                <div className="sidebar-backdrop" onClick={closeSidebar} aria-hidden="true" />
            )}

            <div className="app-main">
                <Header
                    {...headerProps}
                    isMenuOpen={isSidebarOpen}
                    onMenuClick={() => setIsSidebarOpen(true)}
                />
                <main className="app-content">{children}</main>
            </div>
        </div>
    );
}