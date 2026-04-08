import { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import './layout.css';

const styles = {
    wrapper: {
        display: 'flex',
        minHeight: '100vh',
    },
    content: {
        flex: 1,
        padding: '24px 32px',
        overflowY: 'auto',
        backgroundColor: '#f8fafc',
        minHeight: '100vh',
    },
};

export default function MainLayout({ children }) {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(
        () => window.innerWidth < 768
    );

    useEffect(() => {
        const onResize = () => {
            setSidebarCollapsed(window.innerWidth < 768);
        };
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    return (
        <div style={styles.wrapper}>
            <Sidebar
                collapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed((c) => !c)}
            />
            <main style={styles.content}>{children}</main>
        </div>
    );
}
