import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';

const ROLES = ['GeneralManager', 'Manager', 'Cashier', 'Driver'];

const PERMISSION_GROUPS = [
    {
        category: 'Menu Items',
        permissions: ['MenuItems.View', 'MenuItems.Create', 'MenuItems.Edit', 'MenuItems.Delete'],
    },
    {
        category: 'Toppings',
        permissions: ['Toppings.View', 'Toppings.Create', 'Toppings.Edit', 'Toppings.Delete'],
    },
    {
        category: 'Sides',
        permissions: ['Sides.View', 'Sides.Create', 'Sides.Edit', 'Sides.Delete'],
    },
    {
        category: 'Allergens',
        permissions: ['Allergens.View', 'Allergens.Create', 'Allergens.Edit', 'Allergens.Delete'],
    },
    {
        category: 'Orders',
        permissions: [
            'Orders.View', 'Orders.Create', 'Orders.Edit', 'Orders.Delete',
            'Orders.Assign', 'Orders.UpdateStatus', 'Orders.ApplyDiscount',
        ],
    },
    {
        category: 'Users',
        permissions: ['Users.View', 'Users.Create', 'Users.Edit', 'Users.Delete', 'Users.ManageRoles'],
    },
    {
        category: 'Settings',
        permissions: ['Settings.View', 'Settings.Edit'],
    },
];

const ROLE_PERMISSIONS = {
    GeneralManager: new Set([
        'MenuItems.View', 'MenuItems.Create', 'MenuItems.Edit', 'MenuItems.Delete',
        'Toppings.View', 'Toppings.Create', 'Toppings.Edit', 'Toppings.Delete',
        'Sides.View', 'Sides.Create', 'Sides.Edit', 'Sides.Delete',
        'Allergens.View', 'Allergens.Create', 'Allergens.Edit', 'Allergens.Delete',
        'Orders.View', 'Orders.Create', 'Orders.Edit', 'Orders.Delete',
        'Orders.Assign', 'Orders.UpdateStatus', 'Orders.ApplyDiscount',
        'Users.View', 'Users.Create', 'Users.Edit', 'Users.Delete', 'Users.ManageRoles',
        'Settings.View', 'Settings.Edit',
    ]),
    Manager: new Set([
        'MenuItems.View', 'MenuItems.Create', 'MenuItems.Edit', 'MenuItems.Delete',
        'Toppings.View', 'Toppings.Create', 'Toppings.Edit', 'Toppings.Delete',
        'Sides.View', 'Sides.Create', 'Sides.Edit', 'Sides.Delete',
        'Allergens.View', 'Allergens.Create', 'Allergens.Edit', 'Allergens.Delete',
        'Orders.View', 'Orders.Create', 'Orders.Edit', 'Orders.Delete',
        'Orders.Assign', 'Orders.UpdateStatus', 'Orders.ApplyDiscount',
        'Users.View', 'Users.Create', 'Users.Edit',
        'Settings.View',
    ]),
    Cashier: new Set([
        'Orders.View', 'Orders.Create', 'Orders.Edit', 'Orders.UpdateStatus',
        'MenuItems.View',
        'Toppings.View',
        'Sides.View',
        'Allergens.View',
    ]),
    Driver: new Set([
        'Orders.View',
        'Orders.UpdateStatus',
    ]),
};

const styles = {
    container: { padding: 24 },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
    title: { fontSize: 24, fontWeight: 700, margin: 0 },
    note: {
        backgroundColor: '#eff6ff',
        border: '1px solid #bfdbfe',
        borderRadius: 6,
        padding: '10px 14px',
        fontSize: 13,
        color: '#1e40af',
        marginBottom: 20,
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 14,
        backgroundColor: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 8,
        overflow: 'hidden',
    },
    th: {
        padding: '10px 14px',
        textAlign: 'center',
        fontWeight: 600,
        backgroundColor: '#f8fafc',
        borderBottom: '2px solid #e2e8f0',
        borderRight: '1px solid #e2e8f0',
    },
    thPermission: {
        padding: '10px 14px',
        textAlign: 'left',
        fontWeight: 600,
        backgroundColor: '#f8fafc',
        borderBottom: '2px solid #e2e8f0',
        borderRight: '1px solid #e2e8f0',
        minWidth: 200,
    },
    categoryRow: (collapsed) => ({
        cursor: 'pointer',
        userSelect: 'none',
    }),
    categoryCell: {
        padding: '10px 14px',
        fontWeight: 700,
        backgroundColor: '#f1f5f9',
        borderBottom: '1px solid #e2e8f0',
        fontSize: 13,
        textTransform: 'uppercase',
        letterSpacing: '0.03em',
        color: '#475569',
    },
    permCell: {
        padding: '8px 14px',
        textAlign: 'left',
        borderBottom: '1px solid #f1f5f9',
        borderRight: '1px solid #f1f5f9',
        color: '#334155',
        paddingLeft: 28,
    },
    checkCell: {
        padding: '8px 14px',
        textAlign: 'center',
        borderBottom: '1px solid #f1f5f9',
        borderRight: '1px solid #f1f5f9',
    },
    check: { color: '#16a34a', fontWeight: 700, fontSize: 16 },
    cross: { color: '#dc2626', fontSize: 14, opacity: 0.3 },
    arrow: { display: 'inline-block', marginRight: 8, fontSize: 12, transition: 'transform 0.15s' },
};

function permissionLabel(perm) {
    const parts = perm.split('.');
    return parts[1] || perm;
}

export default function RolesPermissionsPage() {
    const { hasPermission } = useAuth();
    const [collapsed, setCollapsed] = useState({});

    if (!hasPermission('Users.ManageRoles')) {
        return <div style={styles.container}><p>You do not have permission to view this page.</p></div>;
    }

    const toggleCategory = (cat) => {
        setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.title}>Roles &amp; Permissions</h2>
            </div>

            <div style={styles.note}>
                ℹ️ This is a read-only view. Role permissions are defined in server-side code.
                To change permission assignments, update <strong>RolePermissions.cs</strong> and redeploy.
            </div>

            <table style={styles.table}>
                <thead>
                    <tr>
                        <th style={styles.thPermission}>Permission</th>
                        {ROLES.map((role) => (
                            <th key={role} style={styles.th}>{role}</th>
                        ))}
                    </tr>
                </thead>
                {PERMISSION_GROUPS.map((group) => {
                    const isCollapsed = collapsed[group.category];
                    return (
                        <tbody key={group.category}>
                            <tr
                                style={styles.categoryRow(isCollapsed)}
                                onClick={() => toggleCategory(group.category)}
                            >
                                <td
                                    colSpan={ROLES.length + 1}
                                    style={styles.categoryCell}
                                >
                                    <span style={{
                                        ...styles.arrow,
                                        transform: isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                                    }}>
                                        ▼
                                    </span>
                                    {group.category}
                                </td>
                            </tr>
                            {!isCollapsed && group.permissions.map((perm) => (
                                <tr key={perm}>
                                    <td style={styles.permCell}>{permissionLabel(perm)}</td>
                                    {ROLES.map((role) => (
                                        <td key={role} style={styles.checkCell}>
                                            {ROLE_PERMISSIONS[role]?.has(perm)
                                                ? <span style={styles.check}>✓</span>
                                                : <span style={styles.cross}>✕</span>
                                            }
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    );
                })}
            </table>
        </div>
    );
}
