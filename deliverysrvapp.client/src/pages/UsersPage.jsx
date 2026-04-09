import { useCallback, useEffect, useState } from 'react';
import DataGrid, {
    Column,
    Paging,
    HeaderFilter,
    Sorting,
} from 'devextreme-react/data-grid';
import { Popup } from 'devextreme-react/popup';
import { Form, SimpleItem, GroupItem } from 'devextreme-react/form';
import { getUsers, createUser, updateUser, deleteUser } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import notify from 'devextreme/ui/notify';

const ALL_ROLES = ['GeneralManager', 'Manager', 'Driver', 'Cashier'];

export default function UsersPage() {
    const { hasPermission } = useAuth();
    const [users, setUsers] = useState([]);
    const [popupVisible, setPopupVisible] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({});
    const [selectedRoles, setSelectedRoles] = useState([]);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);

    const canCreate = hasPermission('Users.Create');
    const canEdit = hasPermission('Users.Edit');
    const canDelete = hasPermission('Users.Delete');

    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setUsers(await getUsers());
        } catch (e) {
            notify('Failed to load users: ' + e.message, 'error', 3000);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const openCreate = useCallback(() => {
        setEditingUser(null);
        setFormData({ email: '', password: '', firstName: '', lastName: '' });
        setSelectedRoles([]);
        setPopupVisible(true);
    }, []);

    const openEdit = useCallback((user) => {
        setEditingUser(user);
        setFormData({
            email: user.email || '',
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            resetPassword: '',
        });
        setSelectedRoles(user.roles || []);
        setPopupVisible(true);
    }, []);

    const handleSave = useCallback(async () => {
        const payload = {
            email: formData.email,
            firstName: formData.firstName,
            lastName: formData.lastName,
            roles: selectedRoles,
        };

        if (editingUser) {
            if (formData.resetPassword) {
                payload.password = formData.resetPassword;
            }
        } else {
            payload.password = formData.password;
        }

        try {
            if (editingUser) {
                await updateUser(editingUser.id, payload);
            } else {
                await createUser(payload);
            }
            setPopupVisible(false);
            await load();
            notify('User saved', 'success', 2000);
        } catch (err) {
            notify('Failed to save user: ' + err.message, 'error', 3000);
        }
    }, [formData, selectedRoles, editingUser, load]);

    const confirmDelete = useCallback((user) => {
        setUserToDelete(user);
        setConfirmVisible(true);
    }, []);

    const handleDelete = useCallback(async () => {
        if (!userToDelete) return;
        try {
            await deleteUser(userToDelete.id);
            setConfirmVisible(false);
            setUserToDelete(null);
            await load();
            notify('User deleted', 'success', 2000);
        } catch (err) {
            notify('Failed to delete user: ' + err.message, 'error', 3000);
        }
    }, [userToDelete, load]);

    const toggleRole = useCallback((role) => {
        setSelectedRoles(prev =>
            prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
        );
    }, []);

    if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading...</div>;

    return (
        <div>
            <h2>Users</h2>
            <DataGrid
                dataSource={users}
                keyExpr="id"
                showBorders
                columnAutoWidth
                noDataText="No users found."
            >
                <Paging defaultPageSize={20} />
                <HeaderFilter visible />
                <Sorting mode="multiple" />
                <Column dataField="id" width={70} visible={false} />
                <Column dataField="email" caption="Email" />
                <Column dataField="firstName" caption="First Name" />
                <Column dataField="lastName" caption="Last Name" />
                <Column
                    dataField="roles"
                    caption="Roles"
                    allowSorting={false}
                    cellRender={({ value }) => (
                        <span>
                            {(value || []).map(r => (
                                <span key={r} style={{
                                    display: 'inline-block',
                                    background: '#e0e7ef',
                                    color: '#333',
                                    borderRadius: 12,
                                    padding: '2px 10px',
                                    marginRight: 4,
                                    fontSize: 12,
                                }}>{r}</span>
                            ))}
                        </span>
                    )}
                />
                <Column dataField="isActive" caption="Active" dataType="boolean" width={80} />
                <Column dataField="createdAt" caption="Created" dataType="datetime" width={160} />
                {(canEdit || canDelete) && (
                    <Column
                        caption="Actions"
                        width={150}
                        allowSorting={false}
                        allowFiltering={false}
                        cellRender={({ data }) => (
                            <span style={{ display: 'flex', gap: 6 }}>
                                {canEdit && (
                                    <button
                                        onClick={() => openEdit(data)}
                                        style={{
                                            padding: '4px 12px', borderRadius: 4,
                                            border: '1px solid #337ab7', background: '#fff',
                                            color: '#337ab7', cursor: 'pointer', fontSize: 12,
                                        }}
                                    >Edit</button>
                                )}
                                {canDelete && (
                                    <button
                                        onClick={() => confirmDelete(data)}
                                        style={{
                                            padding: '4px 12px', borderRadius: 4,
                                            border: '1px solid #d9534f', background: '#fff',
                                            color: '#d9534f', cursor: 'pointer', fontSize: 12,
                                        }}
                                    >Delete</button>
                                )}
                            </span>
                        )}
                    />
                )}
            </DataGrid>

            {canCreate && (
                <div style={{ marginTop: 10 }}>
                    <button
                        onClick={openCreate}
                        style={{
                            padding: '8px 20px', background: '#337ab7', color: '#fff',
                            border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 14,
                        }}
                    >+ Add User</button>
                </div>
            )}

            <Popup
                visible={popupVisible}
                onHiding={() => setPopupVisible(false)}
                title={editingUser ? 'Edit User' : 'New User'}
                width={500}
                height="auto"
                maxHeight="90vh"
                showCloseButton
                dragEnabled
            >
                <div style={{ padding: '0 10px 10px' }}>
                    <Form
                        formData={formData}
                        labelLocation="top"
                        onFieldDataChanged={(e) => {
                            setFormData(prev => ({ ...prev, [e.dataField]: e.value }));
                        }}
                    >
                        <SimpleItem dataField="email" isRequired editorOptions={{ mode: 'email' }} />
                        {!editingUser && (
                            <SimpleItem dataField="password" isRequired editorOptions={{ mode: 'password' }} />
                        )}
                        {editingUser && (
                            <SimpleItem
                                dataField="resetPassword"
                                label={{ text: 'Reset Password (optional)' }}
                                editorOptions={{ mode: 'password' }}
                            />
                        )}
                        <GroupItem colCount={2}>
                            <SimpleItem dataField="firstName" label={{ text: 'First Name' }} />
                            <SimpleItem dataField="lastName" label={{ text: 'Last Name' }} />
                        </GroupItem>
                    </Form>

                    <h4 style={{ margin: '15px 0 8px' }}>Roles</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {ALL_ROLES.map(role => (
                            <label key={role} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={selectedRoles.includes(role)}
                                    onChange={() => toggleRole(role)}
                                />
                                {role}
                            </label>
                        ))}
                    </div>

                    <div style={{ marginTop: 20, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                        <button
                            onClick={() => setPopupVisible(false)}
                            style={{ padding: '8px 20px', borderRadius: 4, border: '1px solid #ccc', background: '#fff', cursor: 'pointer' }}
                        >Cancel</button>
                        <button
                            onClick={handleSave}
                            style={{ padding: '8px 20px', borderRadius: 4, border: 'none', background: '#337ab7', color: '#fff', cursor: 'pointer' }}
                        >Save</button>
                    </div>
                </div>
            </Popup>

            <Popup
                visible={confirmVisible}
                onHiding={() => setConfirmVisible(false)}
                title="Confirm Delete"
                width={400}
                height="auto"
                showCloseButton
            >
                <div style={{ padding: '10px' }}>
                    <p>Are you sure you want to delete user <strong>{userToDelete?.email}</strong>?</p>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
                        <button
                            onClick={() => setConfirmVisible(false)}
                            style={{ padding: '8px 20px', borderRadius: 4, border: '1px solid #ccc', background: '#fff', cursor: 'pointer' }}
                        >Cancel</button>
                        <button
                            onClick={handleDelete}
                            style={{ padding: '8px 20px', borderRadius: 4, border: 'none', background: '#d9534f', color: '#fff', cursor: 'pointer' }}
                        >Delete</button>
                    </div>
                </div>
            </Popup>
        </div>
    );
}
