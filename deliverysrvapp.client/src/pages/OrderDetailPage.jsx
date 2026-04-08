import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataGrid, { Column } from 'devextreme-react/data-grid';
import { Popup } from 'devextreme-react/popup';
import { TextBox } from 'devextreme-react/text-box';
import { NumberBox } from 'devextreme-react/number-box';
import { SelectBox } from 'devextreme-react/select-box';
import { Button } from 'devextreme-react/button';
import notify from 'devextreme/ui/notify';
import {
    getOrder,
    getStatusTransitions,
    updateOrderStatus,
    assignOrder,
    unassignOrder,
    addLineItemDiscount,
} from '../api/orderApi';
import { getUsers } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';

function StatusBadge({ name, color }) {
    return (
        <span
            style={{
                display: 'inline-block',
                padding: '4px 14px',
                borderRadius: 12,
                backgroundColor: color || '#888',
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
            }}
        >
            {name}
        </span>
    );
}

function Section({ title, children }) {
    return (
        <div style={{ marginBottom: 24 }}>
            <h3 style={{ margin: '0 0 10px', borderBottom: '1px solid #ddd', paddingBottom: 6 }}>{title}</h3>
            {children}
        </div>
    );
}

export default function OrderDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { hasPermission } = useAuth();

    const [order, setOrder] = useState(null);
    const [transitions, setTransitions] = useState([]);
    const [loading, setLoading] = useState(true);

    // Assign popup state
    const [assignPopup, setAssignPopup] = useState(false);
    const [users, setUsers] = useState([]);
    const [assignUserId, setAssignUserId] = useState('');
    const [assignRole, setAssignRole] = useState('');

    // Discount popup state
    const [discountPopup, setDiscountPopup] = useState(false);
    const [discountLineItemId, setDiscountLineItemId] = useState(null);
    const [discountType, setDiscountType] = useState('Fixed');
    const [discountValue, setDiscountValue] = useState(0);
    const [discountReason, setDiscountReason] = useState('');

    const loadOrder = useCallback(async () => {
        try {
            const data = await getOrder(id);
            setOrder(data);
            if (data.currentStatusId) {
                try {
                    setTransitions(await getStatusTransitions(data.currentStatusId));
                } catch {
                    setTransitions([]);
                }
            }
        } catch (e) {
            notify('Failed to load order: ' + e.message, 'error', 3000);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadOrder();
    }, [loadOrder]);

    const handleStatusChange = useCallback(async (statusId, statusName) => {
        if (statusName?.toLowerCase() === 'cancelled') {
            if (!window.confirm('Are you sure you want to cancel this order?')) return;
        }
        try {
            await updateOrderStatus(id, { statusId });
            notify('Status updated', 'success', 2000);
            await loadOrder();
        } catch (e) {
            notify('Failed to update status: ' + e.message, 'error', 3000);
        }
    }, [id, loadOrder]);

    const openAssignPopup = useCallback(async () => {
        try {
            setUsers(await getUsers());
        } catch (e) {
            notify('Failed to load users: ' + e.message, 'error', 3000);
        }
        setAssignUserId('');
        setAssignRole('');
        setAssignPopup(true);
    }, []);

    const handleAssign = useCallback(async () => {
        if (!assignUserId || !assignRole) {
            notify('Please select a user and role', 'warning', 2000);
            return;
        }
        try {
            await assignOrder(id, { userId: assignUserId, role: assignRole });
            notify('User assigned', 'success', 2000);
            setAssignPopup(false);
            await loadOrder();
        } catch (e) {
            notify('Failed to assign: ' + e.message, 'error', 3000);
        }
    }, [id, assignUserId, assignRole, loadOrder]);

    const handleUnassign = useCallback(async (assignmentId) => {
        try {
            await unassignOrder(id, assignmentId);
            notify('User unassigned', 'success', 2000);
            await loadOrder();
        } catch (e) {
            notify('Failed to unassign: ' + e.message, 'error', 3000);
        }
    }, [id, loadOrder]);

    const openDiscountPopup = useCallback((lineItemId) => {
        setDiscountLineItemId(lineItemId);
        setDiscountType('Fixed');
        setDiscountValue(0);
        setDiscountReason('');
        setDiscountPopup(true);
    }, []);

    const handleAddDiscount = useCallback(async () => {
        if (discountValue <= 0) {
            notify('Discount value must be greater than 0', 'warning', 2000);
            return;
        }
        try {
            await addLineItemDiscount(id, discountLineItemId, {
                discountType,
                discountValue,
                reason: discountReason || undefined,
            });
            notify('Discount applied', 'success', 2000);
            setDiscountPopup(false);
            await loadOrder();
        } catch (e) {
            notify('Failed to apply discount: ' + e.message, 'error', 3000);
        }
    }, [id, discountLineItemId, discountType, discountValue, discountReason, loadOrder]);

    if (loading) return <div>Loading...</div>;
    if (!order) return <div>Order not found. <button onClick={() => navigate('/orders')}>Back to Orders</button></div>;

    const lineItems = (order.lineItems || []).map((li) => ({
        ...li,
        menuItemName: li.menuItem?.name || li.menuItemId,
        variationName: li.variation?.name || '',
        sidesText: (li.sides || []).map((s) => s.side?.name || s.sideId).join(', '),
        toppingsText: (li.toppings || []).map((t) => t.topping?.name || t.toppingId).join(', '),
        discountSum: (li.discounts || []).reduce((sum, d) => sum + d.discountValue, 0),
    }));

    const activeAssignments = (order.userAssignments || []).filter((a) => a.isActive);
    const statusHistory = [...(order.statusHistory || [])].sort(
        (a, b) => new Date(a.changedAt || a.createdAt) - new Date(b.changedAt || b.createdAt)
    );

    return (
        <div>
            {/* Back button */}
            <button
                onClick={() => navigate('/orders')}
                style={{ background: 'none', border: 'none', color: '#337ab7', cursor: 'pointer', padding: 0, marginBottom: 12, fontSize: 14 }}
            >
                &larr; Back to Orders
            </button>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0 }}>Order #{order.id}</h2>
                <StatusBadge name={order.currentStatus?.name || 'Unknown'} color={order.currentStatus?.color} />
                <span style={{ color: '#666' }}>{order.orderType}</span>
                <span style={{ color: '#999', fontSize: 13 }}>
                    Created: {new Date(order.createdAt).toLocaleString()}
                </span>
            </div>

            {/* Customer Info */}
            <Section title="Customer">
                <div style={{ display: 'flex', gap: 30, flexWrap: 'wrap' }}>
                    {order.customerName && <div><strong>Name:</strong> {order.customerName}</div>}
                    {order.customerPhone && <div><strong>Phone:</strong> {order.customerPhone}</div>}
                    {order.customerAddress && <div><strong>Address:</strong> {order.customerAddress}</div>}
                    {order.notes && <div><strong>Notes:</strong> {order.notes}</div>}
                </div>
            </Section>

            {/* Line Items */}
            <Section title="Line Items">
                <DataGrid
                    dataSource={lineItems}
                    keyExpr="id"
                    showBorders
                    columnAutoWidth
                >
                    <Column dataField="menuItemName" caption="Menu Item" />
                    <Column dataField="variationName" caption="Variation" />
                    <Column dataField="quantity" caption="Qty" width={60} dataType="number" />
                    <Column dataField="unitPrice" caption="Unit Price" dataType="number" format="currency" width={100} />
                    <Column dataField="sidesText" caption="Sides" />
                    <Column dataField="toppingsText" caption="Toppings" />
                    <Column dataField="discountSum" caption="Discounts" dataType="number" format="currency" width={100} />
                    <Column dataField="lineTotal" caption="Line Total" dataType="number" format="currency" width={110} />
                    <Column dataField="specialInstructions" caption="Instructions" />
                    {hasPermission('Orders.ApplyDiscount') && (
                        <Column
                            caption=""
                            width={120}
                            cellRender={({ data }) => (
                                <button
                                    onClick={() => openDiscountPopup(data.id)}
                                    style={{ padding: '3px 10px', fontSize: 12, cursor: 'pointer' }}
                                >
                                    Add Discount
                                </button>
                            )}
                        />
                    )}
                </DataGrid>
            </Section>

            {/* Order Totals */}
            <Section title="Order Totals">
                <table style={{ borderCollapse: 'collapse', minWidth: 250 }}>
                    <tbody>
                        {[
                            ['SubTotal', order.subTotal],
                            ['Discount Total', order.discountTotal],
                            ['Tax', order.taxAmount],
                            ['Delivery Fee', order.deliveryFee],
                        ].map(([label, val]) => (
                            <tr key={label}>
                                <td style={{ padding: '4px 16px 4px 0', color: '#555' }}>{label}:</td>
                                <td style={{ textAlign: 'right' }}>${(val ?? 0).toFixed(2)}</td>
                            </tr>
                        ))}
                        <tr style={{ fontWeight: 700, borderTop: '2px solid #333' }}>
                            <td style={{ padding: '6px 16px 4px 0' }}>Total:</td>
                            <td style={{ textAlign: 'right', paddingTop: 6 }}>${(order.totalAmount ?? 0).toFixed(2)}</td>
                        </tr>
                    </tbody>
                </table>
            </Section>

            {/* Status Actions */}
            {hasPermission('Orders.UpdateStatus') && transitions.length > 0 && (
                <Section title="Status Actions">
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {transitions.map((t) => (
                            <Button
                                key={t.toStatusId}
                                text={t.toStatus?.name || `Status ${t.toStatusId}`}
                                onClick={() => handleStatusChange(t.toStatusId, t.toStatus?.name)}
                                type={t.toStatus?.name?.toLowerCase() === 'cancelled' ? 'danger' : 'default'}
                                stylingMode="contained"
                            />
                        ))}
                    </div>
                </Section>
            )}

            {/* Assignments */}
            <Section title="Assignments">
                {activeAssignments.length > 0 ? (
                    <table style={{ borderCollapse: 'collapse', width: '100%', maxWidth: 500 }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'left' }}>
                                <th style={{ padding: '6px 12px 6px 0' }}>User</th>
                                <th style={{ padding: '6px 12px 6px 0' }}>Role</th>
                                <th style={{ padding: '6px 12px 6px 0' }}>Assigned</th>
                                {hasPermission('Orders.Assign') && <th></th>}
                            </tr>
                        </thead>
                        <tbody>
                            {activeAssignments.map((a) => (
                                <tr key={a.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '6px 12px 6px 0' }}>{a.userId}</td>
                                    <td style={{ padding: '6px 12px 6px 0' }}>{a.role}</td>
                                    <td style={{ padding: '6px 12px 6px 0' }}>{new Date(a.assignedAt).toLocaleString()}</td>
                                    {hasPermission('Orders.Assign') && (
                                        <td>
                                            <button
                                                onClick={() => handleUnassign(a.id)}
                                                style={{ padding: '2px 8px', fontSize: 12, cursor: 'pointer', color: '#c00' }}
                                            >
                                                Unassign
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p style={{ color: '#888', margin: 0 }}>No active assignments.</p>
                )}
                {hasPermission('Orders.Assign') && (
                    <button
                        onClick={openAssignPopup}
                        style={{ marginTop: 10, padding: '6px 16px', cursor: 'pointer' }}
                    >
                        + Assign User
                    </button>
                )}
            </Section>

            {/* Status History */}
            <Section title="Status History">
                {statusHistory.length > 0 ? (
                    <div style={{ borderLeft: '3px solid #337ab7', paddingLeft: 16 }}>
                        {statusHistory.map((sh, i) => (
                            <div key={i} style={{ marginBottom: 12 }}>
                                <div style={{ fontWeight: 600 }}>
                                    {sh.orderStatus?.name || `Status ${sh.orderStatusId}`}
                                </div>
                                <div style={{ fontSize: 12, color: '#888' }}>
                                    {new Date(sh.changedAt || sh.createdAt).toLocaleString()}
                                    {sh.changedByUserId && <span> &mdash; by {sh.changedByUserId}</span>}
                                </div>
                                {sh.notes && <div style={{ fontSize: 13, color: '#555', marginTop: 2 }}>{sh.notes}</div>}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p style={{ color: '#888', margin: 0 }}>No status history.</p>
                )}
            </Section>

            {/* Assign User Popup */}
            <Popup
                visible={assignPopup}
                onHiding={() => setAssignPopup(false)}
                title="Assign User"
                width={400}
                height={280}
                showCloseButton
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 10 }}>
                    <SelectBox
                        placeholder="Select user"
                        items={users}
                        displayExpr="email"
                        valueExpr="id"
                        value={assignUserId}
                        onValueChanged={(e) => setAssignUserId(e.value)}
                    />
                    <TextBox
                        placeholder="Role (e.g. Driver, Preparer)"
                        value={assignRole}
                        onValueChanged={(e) => setAssignRole(e.value)}
                    />
                    <Button text="Assign" type="default" stylingMode="contained" onClick={handleAssign} />
                </div>
            </Popup>

            {/* Add Discount Popup */}
            <Popup
                visible={discountPopup}
                onHiding={() => setDiscountPopup(false)}
                title="Add Discount"
                width={400}
                height={340}
                showCloseButton
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 10 }}>
                    <SelectBox
                        placeholder="Discount Type"
                        items={['Fixed', 'Percentage']}
                        value={discountType}
                        onValueChanged={(e) => setDiscountType(e.value)}
                    />
                    <NumberBox
                        placeholder="Value"
                        value={discountValue}
                        onValueChanged={(e) => setDiscountValue(e.value)}
                        min={0}
                    />
                    <TextBox
                        placeholder="Reason (optional)"
                        value={discountReason}
                        onValueChanged={(e) => setDiscountReason(e.value)}
                    />
                    <Button text="Apply Discount" type="default" stylingMode="contained" onClick={handleAddDiscount} />
                </div>
            </Popup>
        </div>
    );
}
