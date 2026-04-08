import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const navSections = [
    {
        label: 'Orders',
        anyPermission: ['Orders.View', 'Orders.Create', 'Orders.UpdateStatus'],
        items: [
            { label: 'Order Manager', path: '/orders/manager', permission: 'Orders.View', icon: 'contentlayout' },
            { label: 'All Orders', path: '/orders', permission: 'Orders.View', icon: 'orderedlist', exact: true },
            { label: 'New Order', path: '/orders/new', permission: 'Orders.Create', icon: 'add' },
            { label: 'Order Status', path: '/orders/manager?view=status', permission: 'Orders.UpdateStatus', icon: 'refresh' },
            { label: 'Order History', path: '/orders/manager?view=history', permission: 'Orders.View', icon: 'clock' },
            { label: 'Invoices', path: '/orders/manager?view=invoices', permission: 'Orders.View', icon: 'print' },
        ],
    },
    {
        label: 'Menu Management',
        anyPermission: ['MenuItems.View', 'Toppings.View', 'Sides.View', 'Allergens.View'],
        items: [
            { label: 'Menu Items', path: '/menu-items', permission: 'MenuItems.View', icon: 'box' },
            { label: 'Toppings', path: '/toppings', permission: 'Toppings.View', icon: 'tags' },
            { label: 'Sides', path: '/sides', permission: 'Sides.View', icon: 'columnfield' },
            { label: 'Allergens', path: '/allergens', permission: 'Allergens.View', icon: 'warning' },
        ],
    },
    {
        label: 'Settings',
        anyPermission: ['Settings.View', 'Users.View'],
        items: [
            { label: 'Users', path: '/users', permission: 'Users.View', icon: 'user' },
            { label: 'Roles & Permissions', path: '/roles', permission: 'Users.ManageRoles', icon: 'key' },
        ],
    },
];

const styles = {
    sidebar: {
        width: 250,
        minWidth: 250,
        height: '100vh',
        backgroundColor: '#1e293b',
        color: '#e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    header: {
        padding: '20px 16px',
        borderBottom: '1px solid #334155',
        fontSize: 18,
        fontWeight: 700,
        color: '#fff',
    },
    nav: {
        flex: 1,
        overflowY: 'auto',
        padding: '8px 0',
    },
    sectionLabel: {
        padding: '12px 16px 4px',
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        color: '#94a3b8',
    },
    navItem: (active) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 16px 8px 24px',
        fontSize: 14,
        cursor: 'pointer',
        backgroundColor: active ? '#334155' : 'transparent',
        color: active ? '#fff' : '#cbd5e1',
        border: 'none',
        width: '100%',
        textAlign: 'left',
        borderLeft: active ? '3px solid #3b82f6' : '3px solid transparent',
    }),
    userSection: {
        borderTop: '1px solid #334155',
        padding: 16,
    },
    userName: {
        fontSize: 14,
        fontWeight: 600,
        color: '#fff',
        marginBottom: 2,
    },
    userRole: {
        fontSize: 12,
        color: '#94a3b8',
        marginBottom: 12,
    },
    logoutBtn: {
        width: '100%',
        padding: '8px 12px',
        border: '1px solid #475569',
        borderRadius: 4,
        backgroundColor: 'transparent',
        color: '#cbd5e1',
        cursor: 'pointer',
        fontSize: 13,
    },
    hamburger: {
        display: 'none',
        position: 'fixed',
        top: 12,
        left: 12,
        zIndex: 1100,
        background: '#1e293b',
        color: '#fff',
        border: 'none',
        borderRadius: 4,
        padding: '8px 12px',
        fontSize: 20,
        cursor: 'pointer',
    },
    overlay: {
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 1000,
    },
};

export default function Sidebar({ collapsed, onToggle }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout, hasPermission, hasAnyPermission } = useAuth();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const handleNav = (path) => {
        navigate(path);
        if (onToggle && window.innerWidth < 768) {
            onToggle();
        }
    };

    return (
        <>
            {/* Hamburger button for small screens */}
            <button
                className="sidebar-hamburger"
                style={styles.hamburger}
                onClick={onToggle}
            >
                ☰
            </button>

            {/* Overlay for mobile */}
            {!collapsed && (
                <div
                    className="sidebar-overlay"
                    style={styles.overlay}
                    onClick={onToggle}
                />
            )}

            <aside
                className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}
                style={styles.sidebar}
            >
                <div style={styles.header}>Delivery Service</div>

                <nav style={styles.nav}>
                    {navSections.map((section) => {
                        if (!hasAnyPermission(section.anyPermission)) return null;
                        const visibleItems = section.items.filter((item) =>
                            hasPermission(item.permission)
                        );
                        if (visibleItems.length === 0) return null;

                        return (
                            <div key={section.label}>
                                <div style={styles.sectionLabel}>{section.label}</div>
                                {visibleItems.map((item) => {
                                    const hasQuery = item.path.includes('?');
                                    let active;
                                    if (hasQuery) {
                                        active = location.pathname + location.search === item.path;
                                    } else if (item.exact) {
                                        active = location.pathname === item.path;
                                    } else {
                                        active = location.pathname.startsWith(item.path);
                                    }
                                    return (
                                        <button
                                            key={item.path}
                                            style={styles.navItem(active)}
                                            onClick={() => handleNav(item.path)}
                                        >
                                            <i className={`dx-icon-${item.icon}`} style={{ fontSize: 16 }} />
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        );
                    })}
                </nav>

                <div style={styles.userSection}>
                    <div style={styles.userName}>
                        {user?.firstName} {user?.lastName}
                    </div>
                    <div style={styles.userRole}>
                        {user?.roles?.join(', ') || 'No role'}
                    </div>
                    <button style={styles.logoutBtn} onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </aside>
        </>
    );
}
