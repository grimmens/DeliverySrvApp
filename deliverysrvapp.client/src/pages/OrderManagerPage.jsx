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
import { Popover } from 'devextreme-react/popover';
import { TextBox } from 'devextreme-react/text-box';
import { TextArea } from 'devextreme-react/text-area';
import { SelectBox } from 'devextreme-react/select-box';
import { NumberBox } from 'devextreme-react/number-box';
import { Button } from 'devextreme-react/button';
import notify from 'devextreme/ui/notify';
import {
    getOrders,
    getOrder,
    getOrderStatuses,
    getStatusTransitions,
    deleteOrder,
    updateOrder,
    updateOrderStatus,
    assignOrder,
    addLineItemDiscount,
    getOrderHistory,
} from '../api/orderApi';
import { getUsers } from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import { InvoicePreview, generateInvoicePdf } from '../components/InvoicePdf';

const ORDER_TYPES = ['Delivery', 'Pickup', 'DineIn'];
const DISCOUNT_TYPES = ['Fixed', 'Percentage'];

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
    const [, setStatuses] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);
    const [transitions, setTransitions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [popoverType, setPopoverType] = useState(null);

    // Edit form state
    const [editForm, setEditForm] = useState({});
    // Change status form state
    const [statusForm, setStatusForm] = useState({ statusId: null, notes: '' });
    // Mark filled form state
    const [filledNotes, setFilledNotes] = useState('');
    // Assign user form state
    const [assignForm, setAssignForm] = useState({ userId: '', role: '' });
    const [users, setUsers] = useState([]);
    // Discount form state
    const [discountForm, setDiscountForm] = useState({ lineItemId: null, discountType: 'Fixed', discountValue: 0, reason: '' });
    // History data
    const [historyData, setHistoryData] = useState([]);
    // Invoice preview state
    const [invoiceOrder, setInvoiceOrder] = useState(null);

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

    const openPopover = useCallback((type) => {
        // Pre-populate form data when opening popovers
        if (type === 'edit-order' && selectedOrderDetail) {
            setEditForm({
                customerName: selectedOrderDetail.customerName || '',
                customerPhone: selectedOrderDetail.customerPhone || '',
                customerAddress: selectedOrderDetail.customerAddress || '',
                notes: selectedOrderDetail.notes || '',
                orderType: selectedOrderDetail.orderType || 'Delivery',
                deliveryFee: selectedOrderDetail.deliveryFee ?? 0,
                taxAmount: selectedOrderDetail.taxAmount ?? 0,
            });
        }
        if (type === 'change-status') {
            setStatusForm({ statusId: null, notes: '' });
        }
        if (type === 'mark-filled') {
            setFilledNotes('');
        }
        if (type === 'assign-user') {
            setAssignForm({ userId: '', role: '' });
            getUsers().then(setUsers).catch(() => setUsers([]));
        }
        if (type === 'apply-discount') {
            setDiscountForm({ lineItemId: null, discountType: 'Fixed', discountValue: 0, reason: '' });
        }
        if (type === 'history') {
            setHistoryData([]);
            if (selectedOrder) {
                getOrderHistory(selectedOrder.id).then(setHistoryData).catch(() => setHistoryData([]));
            }
        }
        setPopoverType(type);
    }, [selectedOrderDetail, selectedOrder]);

    const closePopover = useCallback(() => {
        setPopoverType(null);
    }, []);

    const handleToolbarClick = useCallback((type) => {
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
        if (type === 'print-invoice') {
            getOrder(selectedOrder.id)
                .then((detail) => setInvoiceOrder(detail))
                .catch((e) => notify('Failed to load order: ' + e.message, 'error', 3000));
            return;
        }
        openPopover(type);
    }, [navigate, loadOrders, loadOrderDetail, selectedOrder, requireSelected, openPopover]);

    const handleDeleteConfirm = useCallback(async () => {
        try {
            await deleteOrder(selectedOrder.id);
            notify('Order deleted', 'success', 2000);
            closePopover();
            setSelectedOrder(null);
            setSelectedOrderDetail(null);
            await loadOrders();
        } catch (e) {
            notify('Failed to delete order: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, loadOrders, closePopover]);

    const handleEditSave = useCallback(async () => {
        try {
            await updateOrder(selectedOrder.id, editForm);
            notify('Order updated', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to update order: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, editForm, loadOrders, loadOrderDetail, closePopover]);

    const handleChangeStatus = useCallback(async () => {
        if (!statusForm.statusId) {
            notify('Please select a status', 'warning', 2000);
            return;
        }
        try {
            await updateOrderStatus(selectedOrder.id, { statusId: statusForm.statusId, notes: statusForm.notes });
            notify('Status updated', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to update status: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, statusForm, loadOrders, loadOrderDetail, closePopover]);

    const handleMarkFilledConfirm = useCallback(async () => {
        const readyTransition = transitions.find(
            (t) => t.toStatus?.name?.toLowerCase() === 'ready'
        );
        if (!readyTransition) {
            notify('No "Ready" transition available from current status', 'warning', 3000);
            return;
        }
        try {
            await updateOrderStatus(selectedOrder.id, { statusId: readyTransition.toStatusId, notes: filledNotes });
            notify('Order marked as filled (Ready)', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to update status: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, transitions, filledNotes, loadOrders, loadOrderDetail, closePopover]);

    const handleAssignUser = useCallback(async () => {
        if (!assignForm.userId) {
            notify('Please select a user', 'warning', 2000);
            return;
        }
        try {
            await assignOrder(selectedOrder.id, assignForm);
            notify('User assigned', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to assign user: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, assignForm, loadOrders, loadOrderDetail, closePopover]);

    const handleApplyDiscount = useCallback(async () => {
        if (!discountForm.lineItemId) {
            notify('Please select a line item', 'warning', 2000);
            return;
        }
        if (!discountForm.discountValue || discountForm.discountValue <= 0) {
            notify('Please enter a discount value', 'warning', 2000);
            return;
        }
        try {
            await addLineItemDiscount(selectedOrder.id, discountForm.lineItemId, {
                discountType: discountForm.discountType,
                discountValue: discountForm.discountValue,
                reason: discountForm.reason,
            });
            notify('Discount applied', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to apply discount: ' + e.message, 'error', 3000);
        }
    }, [selectedOrder, discountForm, loadOrders, loadOrderDetail, closePopover]);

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
                onClick: () => handleToolbarClick('delete-order', 'btn-delete-order'),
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
                onClick: () => handleToolbarClick('mark-filled', 'btn-mark-filled'),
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

            {/* Popovers */}
            {/* Edit Order Popover */}
            <Popover
                target="#btn-edit-order"
                visible={popoverType === 'edit-order'}
                onHiding={closePopover}
                shading={false}
                showTitle={true}
                title="Edit Order"
                width={450}
            >
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <TextBox value={editForm.customerName} onValueChanged={(e) => setEditForm(f => ({ ...f, customerName: e.value }))} placeholder="Customer Name" label="Customer Name" labelMode="floating" />
                    <TextBox value={editForm.customerPhone} onValueChanged={(e) => setEditForm(f => ({ ...f, customerPhone: e.value }))} placeholder="Phone" label="Phone" labelMode="floating" />
                    <TextBox value={editForm.customerAddress} onValueChanged={(e) => setEditForm(f => ({ ...f, customerAddress: e.value }))} placeholder="Address" label="Address" labelMode="floating" />
                    <TextArea value={editForm.notes} onValueChanged={(e) => setEditForm(f => ({ ...f, notes: e.value }))} placeholder="Notes" label="Notes" labelMode="floating" height={60} />
                    <SelectBox items={ORDER_TYPES} value={editForm.orderType} onValueChanged={(e) => setEditForm(f => ({ ...f, orderType: e.value }))} label="Order Type" labelMode="floating" />
                    <NumberBox value={editForm.deliveryFee} onValueChanged={(e) => setEditForm(f => ({ ...f, deliveryFee: e.value }))} label="Delivery Fee" labelMode="floating" format="$ #,##0.00" min={0} />
                    <NumberBox value={editForm.taxAmount} onValueChanged={(e) => setEditForm(f => ({ ...f, taxAmount: e.value }))} label="Tax Amount" labelMode="floating" format="$ #,##0.00" min={0} />
                    <Button text="Save Changes" type="success" stylingMode="contained" onClick={handleEditSave} />
                </div>
            </Popover>

            {/* Delete Order Popover */}
            <Popover
                target="#btn-delete-order"
                visible={popoverType === 'delete-order'}
                onHiding={closePopover}
                shading={false}
                showTitle={true}
                title="Delete Order"
                width={300}
            >
                <div style={{ padding: 12 }}>
                    <p style={{ margin: '0 0 12px' }}>
                        Are you sure you want to delete Order #{selectedOrder?.id}? This will cancel the order.
                    </p>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <Button text="Cancel" stylingMode="outlined" onClick={closePopover} />
                        <Button text="Delete" type="danger" stylingMode="contained" onClick={handleDeleteConfirm} />
                    </div>
                </div>
            </Popover>

            {/* Change Status Popover */}
            <Popover
                target="#btn-change-status"
                visible={popoverType === 'change-status'}
                onHiding={closePopover}
                shading={false}
                showTitle={true}
                title="Change Status"
                width={350}
            >
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <SelectBox
                        items={transitions}
                        displayExpr={(item) => item?.toStatus?.name || ''}
                        valueExpr="toStatusId"
                        value={statusForm.statusId}
                        onValueChanged={(e) => setStatusForm(f => ({ ...f, statusId: e.value }))}
                        label="New Status"
                        labelMode="floating"
                        placeholder="Select status..."
                    />
                    <TextBox value={statusForm.notes} onValueChanged={(e) => setStatusForm(f => ({ ...f, notes: e.value }))} label="Notes (optional)" labelMode="floating" />
                    <Button text="Update Status" type="default" stylingMode="contained" onClick={handleChangeStatus} />
                </div>
            </Popover>

            {/* Mark as Filled Popover */}
            <Popover
                target="#btn-mark-filled"
                visible={popoverType === 'mark-filled'}
                onHiding={closePopover}
                shading={false}
                showTitle={true}
                title="Mark as Filled"
                width={300}
            >
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ margin: 0 }}>Mark Order #{selectedOrder?.id} as Ready/Filled?</p>
                    <TextBox value={filledNotes} onValueChanged={(e) => setFilledNotes(e.value)} label="Notes (optional)" labelMode="floating" />
                    <Button text="Mark as Filled" type="success" stylingMode="contained" onClick={handleMarkFilledConfirm} />
                </div>
            </Popover>

            {/* Assign User Popover */}
            <Popover
                target="#btn-assign-user"
                visible={popoverType === 'assign-user'}
                onHiding={closePopover}
                shading={false}
                showTitle={true}
                title="Assign User"
                width={400}
            >
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <SelectBox
                        items={users}
                        displayExpr="email"
                        valueExpr="id"
                        value={assignForm.userId}
                        onValueChanged={(e) => setAssignForm(f => ({ ...f, userId: e.value }))}
                        label="User"
                        labelMode="floating"
                        placeholder="Select user..."
                        searchEnabled={true}
                    />
                    <TextBox value={assignForm.role} onValueChanged={(e) => setAssignForm(f => ({ ...f, role: e.value }))} label="Role" labelMode="floating" placeholder="e.g. Driver, Cashier" />
                    <Button text="Assign" type="default" stylingMode="contained" onClick={handleAssignUser} />
                </div>
            </Popover>

            {/* Apply Discount Popover */}
            <Popover
                target="#btn-apply-discount"
                visible={popoverType === 'apply-discount'}
                onHiding={closePopover}
                shading={false}
                showTitle={true}
                title="Apply Discount"
                width={400}
            >
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <SelectBox
                        items={selectedOrderDetail?.lineItems || []}
                        displayExpr={(item) => item ? `${item.menuItem?.name || 'Item'} (Qty: ${item.quantity})` : ''}
                        valueExpr="id"
                        value={discountForm.lineItemId}
                        onValueChanged={(e) => setDiscountForm(f => ({ ...f, lineItemId: e.value }))}
                        label="Line Item"
                        labelMode="floating"
                        placeholder="Select line item..."
                    />
                    <SelectBox
                        items={DISCOUNT_TYPES}
                        value={discountForm.discountType}
                        onValueChanged={(e) => setDiscountForm(f => ({ ...f, discountType: e.value }))}
                        label="Discount Type"
                        labelMode="floating"
                    />
                    <NumberBox
                        value={discountForm.discountValue}
                        onValueChanged={(e) => setDiscountForm(f => ({ ...f, discountValue: e.value }))}
                        label="Discount Value"
                        labelMode="floating"
                        min={0}
                        format={discountForm.discountType === 'Percentage' ? "#0'%'" : '$ #,##0.00'}
                    />
                    <TextBox value={discountForm.reason} onValueChanged={(e) => setDiscountForm(f => ({ ...f, reason: e.value }))} label="Reason" labelMode="floating" />
                    <Button text="Apply" type="default" stylingMode="contained" onClick={handleApplyDiscount} />
                </div>
            </Popover>

            {/* History Popover */}
            <Popover
                target="#btn-history"
                visible={popoverType === 'history'}
                onHiding={closePopover}
                shading={false}
                showTitle={true}
                title={`Order #${selectedOrder?.id} - Audit History`}
                width={500}
                height={400}
            >
                <div style={{ padding: 12, maxHeight: 340, overflowY: 'auto' }}>
                    {historyData.length === 0 ? (
                        <p style={{ color: '#888', margin: 0 }}>No audit history found.</p>
                    ) : (
                        historyData.map((entry, i) => (
                            <div key={i} style={{ padding: '8px 0', borderBottom: i < historyData.length - 1 ? '1px solid #eee' : 'none' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong>{entry.action}</strong>
                                    <span style={{ fontSize: 12, color: '#888' }}>{new Date(entry.createdAt).toLocaleString()}</span>
                                </div>
                                {entry.details && <div style={{ fontSize: 13, color: '#555', marginTop: 2 }}>{entry.details}</div>}
                                {entry.performedByUserId && <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>By: {entry.performedByUserId}</div>}
                            </div>
                        ))
                    )}
                </div>
            </Popover>

            {/* Invoice Preview Popup */}
            <InvoicePreview order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />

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
