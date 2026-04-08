import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Toolbar, { Item as ToolbarItem } from 'devextreme-react/toolbar';
import DataGrid, {
    Column,
    Paging,
    Selection,
    Sorting,
    HeaderFilter,
    FilterRow,
} from 'devextreme-react/data-grid';
import notify from 'devextreme/ui/notify';
import {
    getOrders,
    getOrder,
    getOrderStatuses,
    getStatusTransitions,
    deleteOrder,
    updateOrderStatus,
} from '../api/orderApi';
import { useAuth } from '../auth/AuthContext';

function StatusBadge({ value, data }) {
    const color = data.currentStatusColor || '#888';
    return (
        <span
            style={{
                display: 'inline-block',
                padding: '2px 10px',
                borderRadius: 12,
                backgroundColor: color,
                color: '#fff',
                fontSize: 12,
                fontWeight: 600,
            }}
        >
            {value}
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

export default function OrderManagerPage() {
    const navigate = useNavigate();
    const { hasPermission } = useAuth();
    const gridRef = useRef(null);

    const [orders, setOrders] = useState([]);
    const [statuses, setStatuses] = useState([]); // eslint-disable-line no-unused-vars -- used by popovers (next step)
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);
    const [transitions, setTransitions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [popoverTarget, setPopoverTarget] = useState(null); // eslint-disable-line no-unused-vars -- used by popovers (next step)
    const [popoverType, setPopoverType] = useState(null); // eslint-disable-line no-unused-vars -- used by popovers (next step)

    const loadOrders = useCallback(async () => {
        try {
            setOrders(await getOrders());
        } catch (e) {
            notify('Failed to load orders: ' + e.message, 'error', 3000);
        } finally {
            setLoading(false);
        }
    }, []);

    const loadStatuses = useCallback(async () => {
        try {
            setStatuses(await getOrderStatuses());
        } catch (e) {
            notify('Failed to load statuses: ' + e.message, 'error', 3000);
        }
    }, []);

    // Load order detail when selection changes
    const loadOrderDetail = useCallback(async (orderId) => {
        if (!orderId) {
            setSelectedOrderDetail(null);
            setTransitions([]);
            return;
        }
        try {
            const detail = await getOrder(orderId);
            setSelectedOrderDetail(detail);
            if (detail.currentStatusId) {
                try {
                    setTransitions(await getStatusTransitions(detail.currentStatusId));
                } catch {
                    setTransitions([]);
                }
            } else {
                setTransitions([]);
            }
        } catch (e) {
            notify('Failed to load order detail: ' + e.message, 'error', 3000);
        }
    }, []);

    useEffect(() => {
        loadOrders();
        loadStatuses();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Auto-refresh every 30 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            loadOrders();
        }, 30000);
        return () => clearInterval(interval);
    }, [loadOrders]);

    const onSelectionChanged = useCallback((e) => {
        const selected = e.selectedRowsData[0] || null;
        setSelectedOrder(selected);
        loadOrderDetail(selected?.id);
    }, [loadOrderDetail]);

    const requireSelected = useCallback(() => {
        if (!selectedOrder) {
            notify('Please select an order first', 'warning', 2000);
            return false;
        }
        return true;
    }, [selectedOrder]);

    const handleToolbarClick = useCallback((type, elementId) => {
        if (type === 'new-order') {
            navigate('/orders/new');
            return;
        }
        if (type === 'refresh') {
            loadOrders();
            if (selectedOrder) loadOrderDetail(selectedOrder.id);
            return;
        }
        if (!requireSelected()) return;
        setPopoverTarget('#' + elementId);
        setPopoverType(type);
    }, [navigate, loadOrders, loadOrderDetail, selectedOrder, requireSelected]);

    const handleDeleteOrder = useCallback(async () => {
        if (!requireSelected()) return;
        if (!window.confirm(`Are you sure you want to delete Order #${selectedOrder.id}?`)) return;
        try {
            await deleteOrder(selectedOrder.id);
            notify('Order deleted', 'success', 2000);
            setSelectedOrder(null);
            setSelectedOrderDetail(null);
            await loadOrders();
        } catch (e) {
            notify('Failed to delete order: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, requireSelected, loadOrders]);

    const handleMarkFilled = useCallback(async () => {
        if (!requireSelected()) return;
        // Find the "Ready" status transition
        const readyTransition = transitions.find(
            (t) => t.toStatus?.name?.toLowerCase() === 'ready'
        );
        if (!readyTransition) {
            notify('Cannot mark as filled - no "Ready" transition available from current status', 'warning', 3000);
            return;
        }
        try {
            await updateOrderStatus(selectedOrder.id, { statusId: readyTransition.toStatusId });
            notify('Order marked as filled (Ready)', 'success', 2000);
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to update status: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, transitions, requireSelected, loadOrders, loadOrderDetail]);

    // Build toolbar items
    const toolbarItems = [];

    // --- Order Actions group ---
    if (hasPermission('Orders.Create')) {
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'add',
                text: 'New Order',
                type: 'default',
                stylingMode: 'contained',
                elementAttr: { id: 'btn-new-order' },
                onClick: () => handleToolbarClick('new-order', 'btn-new-order'),
            },
        });
    }
    if (hasPermission('Orders.Edit')) {
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'edit',
                text: 'Edit Order',
                elementAttr: { id: 'btn-edit-order' },
                onClick: () => handleToolbarClick('edit-order', 'btn-edit-order'),
            },
        });
    }
    if (hasPermission('Orders.Delete')) {
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'trash',
                text: 'Delete Order',
                type: 'danger',
                elementAttr: { id: 'btn-delete-order' },
                onClick: handleDeleteOrder,
            },
        });
    }

    // Separator
    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    // --- Status Flow group ---
    if (hasPermission('Orders.UpdateStatus')) {
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'check',
                text: 'Mark as Filled',
                elementAttr: { id: 'btn-mark-filled' },
                onClick: handleMarkFilled,
            },
        });
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'refresh',
                text: 'Change Status',
                elementAttr: { id: 'btn-change-status' },
                onClick: () => handleToolbarClick('change-status', 'btn-change-status'),
            },
        });
    }

    // Separator
    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    // --- Assignments group ---
    if (hasPermission('Orders.Assign')) {
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'user',
                text: 'Assign User',
                elementAttr: { id: 'btn-assign-user' },
                onClick: () => handleToolbarClick('assign-user', 'btn-assign-user'),
            },
        });
    }

    // Separator
    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    // --- Finance group ---
    if (hasPermission('Orders.ApplyDiscount')) {
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'percent',
                text: 'Apply Discount',
                elementAttr: { id: 'btn-apply-discount' },
                onClick: () => handleToolbarClick('apply-discount', 'btn-apply-discount'),
            },
        });
    }
    if (hasPermission('Orders.View')) {
        toolbarItems.push({
            location: 'before',
            widget: 'dxButton',
            options: {
                icon: 'print',
                text: 'Print Invoice',
                elementAttr: { id: 'btn-print-invoice' },
                onClick: () => handleToolbarClick('print-invoice', 'btn-print-invoice'),
            },
        });
    }

    // Separator
    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    // --- View group (always visible) ---
    toolbarItems.push({
        location: 'before',
        widget: 'dxButton',
        options: {
            icon: 'refresh',
            text: 'Refresh',
            elementAttr: { id: 'btn-refresh' },
            onClick: () => handleToolbarClick('refresh', 'btn-refresh'),
        },
    });
    toolbarItems.push({
        location: 'before',
        widget: 'dxButton',
        options: {
            icon: 'clock',
            text: 'History',
            elementAttr: { id: 'btn-history' },
            onClick: () => handleToolbarClick('history', 'btn-history'),
        },
    });

    // Prepare detail data
    const lineItems = selectedOrderDetail
        ? (selectedOrderDetail.lineItems || []).map((li) => ({
              ...li,
              menuItemName: li.menuItem?.name || li.menuItemId,
              variationName: li.variation?.name || '',
              sidesText: (li.sides || []).map((s) => s.side?.name || s.sideId).join(', '),
              toppingsText: (li.toppings || []).map((t) => t.topping?.name || t.toppingId).join(', '),
              discountSum: (li.discounts || []).reduce((sum, d) => sum + d.discountValue, 0),
          }))
        : [];

    const activeAssignments = selectedOrderDetail
        ? (selectedOrderDetail.userAssignments || []).filter((a) => a.isActive)
        : [];

    const statusHistory = selectedOrderDetail
        ? [...(selectedOrderDetail.statusHistory || [])].sort(
              (a, b) => new Date(a.changedAt || a.createdAt) - new Date(b.changedAt || b.createdAt)
          )
        : [];

    return (
        <div>
            <h2 style={{ margin: '0 0 12px' }}>Order Manager</h2>

            {/* Ribbon Toolbar */}
            <div
                style={{
                    background: '#f8f9fa',
                    borderBottom: '1px solid #ddd',
                    padding: '6px 12px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    marginBottom: 16,
                    borderRadius: '4px 4px 0 0',
                }}
            >
                <Toolbar items={toolbarItems} />
                <style>{`
                    .toolbar-separator {
                        display: inline-block;
                        width: 1px;
                        height: 28px;
                        background: #ccc;
                        margin: 0 4px;
                        vertical-align: middle;
                    }
                `}</style>
            </div>

            {/* Orders DataGrid */}
            <DataGrid
                ref={gridRef}
                dataSource={orders}
                keyExpr="id"
                showBorders
                columnAutoWidth
                hoverStateEnabled
                onSelectionChanged={onSelectionChanged}
                noDataText={loading ? 'Loading...' : 'No orders found'}
            >
                <Selection mode="single" />
                <Paging defaultPageSize={20} />
                <Sorting mode="multiple" />
                <HeaderFilter visible />
                <FilterRow visible />
                <Column dataField="id" caption="ID" width={70} sortOrder="desc" />
                <Column dataField="customerName" caption="Customer" />
                <Column dataField="orderType" caption="Type" width={100} />
                <Column
                    dataField="currentStatus"
                    caption="Status"
                    width={130}
                    cellRender={StatusBadge}
                />
                <Column
                    dataField="lineItemCount"
                    caption="Items"
                    width={70}
                    dataType="number"
                />
                <Column
                    dataField="totalAmount"
                    caption="Total"
                    dataType="number"
                    format="currency"
                    width={100}
                />
                <Column
                    dataField="createdAt"
                    caption="Created"
                    dataType="datetime"
                    format="yyyy-MM-dd HH:mm"
                    width={160}
                />
                <Column
                    dataField="updatedAt"
                    caption="Updated"
                    dataType="datetime"
                    format="yyyy-MM-dd HH:mm"
                    width={160}
                />
            </DataGrid>

            {/* Detail Panel */}
            {selectedOrderDetail && (
                <div style={{ marginTop: 20, padding: 16, border: '1px solid #ddd', borderRadius: 4, background: '#fafafa' }}>
                    {/* Header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0 }}>Order #{selectedOrderDetail.id}</h3>
                        <StatusBadge
                            value={selectedOrderDetail.currentStatus?.name || 'Unknown'}
                            data={{ currentStatusColor: selectedOrderDetail.currentStatus?.color }}
                        />
                        <span style={{ color: '#666' }}>{selectedOrderDetail.orderType}</span>
                        <span style={{ color: '#999', fontSize: 13 }}>
                            Created: {new Date(selectedOrderDetail.createdAt).toLocaleString()}
                        </span>
                    </div>

                    {/* Customer Info */}
                    <Section title="Customer">
                        <div style={{ display: 'flex', gap: 30, flexWrap: 'wrap' }}>
                            {selectedOrderDetail.customerName && <div><strong>Name:</strong> {selectedOrderDetail.customerName}</div>}
                            {selectedOrderDetail.customerPhone && <div><strong>Phone:</strong> {selectedOrderDetail.customerPhone}</div>}
                            {selectedOrderDetail.customerAddress && <div><strong>Address:</strong> {selectedOrderDetail.customerAddress}</div>}
                            {selectedOrderDetail.notes && <div><strong>Notes:</strong> {selectedOrderDetail.notes}</div>}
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
                        </DataGrid>
                    </Section>

                    {/* Order Totals */}
                    <Section title="Order Totals">
                        <table style={{ borderCollapse: 'collapse', minWidth: 250 }}>
                            <tbody>
                                {[
                                    ['SubTotal', selectedOrderDetail.subTotal],
                                    ['Discount Total', selectedOrderDetail.discountTotal],
                                    ['Tax', selectedOrderDetail.taxAmount],
                                    ['Delivery Fee', selectedOrderDetail.deliveryFee],
                                ].map(([label, val]) => (
                                    <tr key={label}>
                                        <td style={{ padding: '4px 16px 4px 0', color: '#555' }}>{label}:</td>
                                        <td style={{ textAlign: 'right' }}>${(val ?? 0).toFixed(2)}</td>
                                    </tr>
                                ))}
                                <tr style={{ fontWeight: 700, borderTop: '2px solid #333' }}>
                                    <td style={{ padding: '6px 16px 4px 0' }}>Total:</td>
                                    <td style={{ textAlign: 'right', paddingTop: 6 }}>${(selectedOrderDetail.totalAmount ?? 0).toFixed(2)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </Section>

                    {/* Assignments */}
                    <Section title="Assignments">
                        {activeAssignments.length > 0 ? (
                            <table style={{ borderCollapse: 'collapse', width: '100%', maxWidth: 500 }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'left' }}>
                                        <th style={{ padding: '6px 12px 6px 0' }}>User</th>
                                        <th style={{ padding: '6px 12px 6px 0' }}>Role</th>
                                        <th style={{ padding: '6px 12px 6px 0' }}>Assigned</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeAssignments.map((a) => (
                                        <tr key={a.id} style={{ borderBottom: '1px solid #eee' }}>
                                            <td style={{ padding: '6px 12px 6px 0' }}>{a.userId}</td>
                                            <td style={{ padding: '6px 12px 6px 0' }}>{a.role}</td>
                                            <td style={{ padding: '6px 12px 6px 0' }}>{new Date(a.assignedAt).toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p style={{ color: '#888', margin: 0 }}>No active assignments.</p>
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
                </div>
            )}
        </div>
    );
}
