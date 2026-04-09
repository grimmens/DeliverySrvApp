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
import { Tooltip } from 'devextreme-react/tooltip';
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
} from '../api/orderApi';
import { getUsers } from '../api/authApi';
import { formatDateTime } from '../utils/dateFormat';
import { useAuth } from '../auth/AuthContext';
import { InvoicePreview } from '../components/InvoicePdf';
import OrderHistoryPanel from '../components/OrderHistoryPanel';

const ORDER_TYPES = ['Delivery', 'Pickup', 'DineIn'];
const DISCOUNT_TYPES = ['Fixed', 'Percentage'];
const ASSIGNMENT_ROLES = ['Driver', 'Cashier', 'Manager', 'Preparer'];

function StatusBadge({ value, data }) {
    const color = data?.currentStatusColor || data?.color || '#888';
    return (
        <span style={{
            display: 'inline-block',
            padding: '2px 10px',
            borderRadius: 12,
            backgroundColor: color,
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
        }}>
            {value}
        </span>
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
    // Submission state for action buttons
    const [submitting, setSubmitting] = useState(false);
    // History panel state
    const [historyVisible, setHistoryVisible] = useState(false);
    // Visible row count after grid filtering
    const [visibleRowCount, setVisibleRowCount] = useState(0);
    const [hasGridFilter, setHasGridFilter] = useState(false);
    // Invoice preview state
    const [invoiceOrder, setInvoiceOrder] = useState(null);
    // Keyboard shortcuts help tooltip
    const [shortcutsTooltipVisible, setShortcutsTooltipVisible] = useState(false);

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
        const interval = setInterval(() => { loadOrders(); }, 30000);
        return () => clearInterval(interval);
    }, [loadOrders]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Allow Escape to close popovers/panels
            if (e.key === 'Escape') {
                if (popoverType) { setPopoverType(null); e.preventDefault(); return; }
                if (historyVisible) { setHistoryVisible(false); e.preventDefault(); return; }
                if (shortcutsTooltipVisible) { setShortcutsTooltipVisible(false); e.preventDefault(); return; }
                if (invoiceOrder) { setInvoiceOrder(null); e.preventDefault(); return; }
            }

            // Skip other shortcuts when a popover/popup is open
            if (popoverType || historyVisible || invoiceOrder) return;

            // Skip when an input-like element is focused
            const tag = document.activeElement?.tagName?.toLowerCase();
            const isEditable = document.activeElement?.isContentEditable;
            if (['input', 'textarea', 'select'].includes(tag) || isEditable) return;

            switch (e.key) {
                case 'n':
                    if (hasPermission('Orders.Create')) {
                        e.preventDefault();
                        navigate('/orders/new');
                    }
                    break;
                case 'r':
                    e.preventDefault();
                    loadOrders();
                    if (selectedOrder) loadOrderDetail(selectedOrder.id);
                    break;
                case 'Delete':
                    if (hasPermission('Orders.Delete') && selectedOrder) {
                        e.preventDefault();
                        openPopover('delete-order');
                    }
                    break;
                case 'Escape':
                    // Deselect current order when nothing else is open
                    if (selectedOrder) {
                        e.preventDefault();
                        gridRef.current?.instance()?.deselectAll();
                        setSelectedOrder(null);
                        setSelectedOrderDetail(null);
                    }
                    break;
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [popoverType, historyVisible, invoiceOrder, shortcutsTooltipVisible, hasPermission, navigate, loadOrders, loadOrderDetail, selectedOrder, openPopover]);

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
            setHistoryVisible(true);
            return;
        }
        setPopoverType(type);
    }, [selectedOrderDetail]);

    const closePopover = useCallback(() => {
        setPopoverType(null);
    }, []);

    const handleToolbarClick = useCallback((type) => {
        if (type === 'new-order') { navigate('/orders/new'); return; }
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
        setSubmitting(true);
        try {
            await deleteOrder(selectedOrder.id);
            notify('Order deleted', 'success', 2000);
            closePopover();
            setSelectedOrder(null);
            setSelectedOrderDetail(null);
            await loadOrders();
        } catch (e) {
            notify('Failed to delete order: ' + e.message, 'error', 3000);
        } finally {
            setSubmitting(false);
        }
    }, [selectedOrder, loadOrders, closePopover]);

    const handleEditSave = useCallback(async () => {
        setSubmitting(true);
        try {
            await updateOrder(selectedOrder.id, editForm);
            notify('Order updated', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to update order: ' + e.message, 'error', 3000);
        } finally {
            setSubmitting(false);
        }
    }, [selectedOrder, editForm, loadOrders, loadOrderDetail, closePopover]);

    const handleChangeStatus = useCallback(async () => {
        if (!statusForm.statusId) {
            notify('Please select a status', 'warning', 2000);
            return;
        }
        setSubmitting(true);
        try {
            await updateOrderStatus(selectedOrder.id, { statusId: statusForm.statusId, notes: statusForm.notes });
            notify('Status updated', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to update status: ' + e.message, 'error', 3000);
        } finally {
            setSubmitting(false);
        }
    }, [selectedOrder, statusForm, loadOrders, loadOrderDetail, closePopover]);

    // Check if "Mark as Filled" (transition to Ready) is available
    const canMarkFilled = transitions.some(
        (t) => t.toStatus?.name?.toLowerCase() === 'ready'
    );

    const handleMarkFilledConfirm = useCallback(async () => {
        const readyTransition = transitions.find(
            (t) => t.toStatus?.name?.toLowerCase() === 'ready'
        );
        if (!readyTransition) {
            notify('No "Ready" transition available from current status', 'warning', 3000);
            return;
        }
        setSubmitting(true);
        try {
            await updateOrderStatus(selectedOrder.id, { statusId: readyTransition.toStatusId, notes: filledNotes });
            notify('Order marked as filled (Ready)', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to update status: ' + e.message, 'error', 3000);
        } finally {
            setSubmitting(false);
        }
    }, [selectedOrder, transitions, filledNotes, loadOrders, loadOrderDetail, closePopover]);

    const handleAssignUser = useCallback(async () => {
        if (!assignForm.userId || !assignForm.role) {
            notify('Please select a user and role', 'warning', 2000);
            return;
        }
        setSubmitting(true);
        try {
            await assignOrder(selectedOrder.id, assignForm);
            notify('User assigned', 'success', 2000);
            closePopover();
            await loadOrders();
            await loadOrderDetail(selectedOrder.id);
        } catch (e) {
            notify('Failed to assign user: ' + e.message, 'error', 3000);
        } finally {
            setSubmitting(false);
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
        setSubmitting(true);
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
        } finally {
            setSubmitting(false);
        }
    }, [selectedOrder, discountForm, loadOrders, loadOrderDetail, closePopover]);

    // Get the selected transition's target status for contextual fields
    const selectedTransition = transitions.find(t => t.toStatusId === statusForm.statusId);
    const targetStatusName = selectedTransition?.toStatus?.name?.toLowerCase() || '';

    // Build toolbar items
    const toolbarItems = [];

    if (hasPermission('Orders.Create')) {
        toolbarItems.push({
            location: 'before', widget: 'dxButton',
            options: { icon: 'add', text: 'New Order', type: 'default', stylingMode: 'contained', elementAttr: { id: 'btn-new-order' }, onClick: () => handleToolbarClick('new-order') },
        });
    }
    if (hasPermission('Orders.Edit')) {
        toolbarItems.push({
            location: 'before', widget: 'dxButton',
            options: { icon: 'edit', text: 'Edit Order', elementAttr: { id: 'btn-edit-order' }, onClick: () => handleToolbarClick('edit-order') },
        });
    }
    if (hasPermission('Orders.Delete')) {
        toolbarItems.push({
            location: 'before', widget: 'dxButton',
            options: { icon: 'trash', text: 'Delete Order', type: 'danger', elementAttr: { id: 'btn-delete-order' }, onClick: () => handleToolbarClick('delete-order') },
        });
    }

    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    if (hasPermission('Orders.UpdateStatus')) {
        // Only show "Mark as Filled" when a Ready transition is available
        if (canMarkFilled && selectedOrder) {
            toolbarItems.push({
                location: 'before', widget: 'dxButton',
                options: { icon: 'check', text: 'Mark as Filled', elementAttr: { id: 'btn-mark-filled' }, onClick: () => handleToolbarClick('mark-filled') },
            });
        }
        toolbarItems.push({
            location: 'before', widget: 'dxButton',
            options: { icon: 'refresh', text: 'Change Status', elementAttr: { id: 'btn-change-status' }, onClick: () => handleToolbarClick('change-status') },
        });
    }

    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    if (hasPermission('Orders.Assign')) {
        toolbarItems.push({
            location: 'before', widget: 'dxButton',
            options: { icon: 'user', text: 'Assign User', elementAttr: { id: 'btn-assign-user' }, onClick: () => handleToolbarClick('assign-user') },
        });
    }

    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    if (hasPermission('Orders.ApplyDiscount')) {
        toolbarItems.push({
            location: 'before', widget: 'dxButton',
            options: { icon: 'percent', text: 'Apply Discount', elementAttr: { id: 'btn-apply-discount' }, onClick: () => handleToolbarClick('apply-discount') },
        });
    }
    if (hasPermission('Orders.View')) {
        toolbarItems.push({
            location: 'before', widget: 'dxButton',
            options: { icon: 'print', text: 'Print Invoice', elementAttr: { id: 'btn-print-invoice' }, onClick: () => handleToolbarClick('print-invoice') },
        });
    }

    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    toolbarItems.push({
        location: 'before', widget: 'dxButton',
        options: { icon: 'refresh', text: 'Refresh', elementAttr: { id: 'btn-refresh' }, onClick: () => handleToolbarClick('refresh') },
    });
    toolbarItems.push({
        location: 'before', widget: 'dxButton',
        options: { icon: 'clock', text: 'History', elementAttr: { id: 'btn-history' }, onClick: () => handleToolbarClick('history') },
    });

    toolbarItems.push({ location: 'before', locateInMenu: 'never', html: '<span class="toolbar-separator"></span>' });

    toolbarItems.push({
        location: 'before', widget: 'dxButton',
        options: {
            icon: 'info',
            hint: 'Keyboard shortcuts',
            stylingMode: 'text',
            elementAttr: { id: 'btn-shortcuts-help' },
            onClick: () => setShortcutsTooltipVisible(v => !v),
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

    // Find user display name for assignments
    const getUserDisplay = (userId) => {
        const u = users.find(u => u.id === userId);
        return u ? u.email : userId;
    };

    return (
        <div>
            <h2 style={{ margin: '0 0 12px' }}>Order Manager</h2>

            {/* Ribbon Toolbar */}
            <div style={{
                background: '#f8f9fa', borderBottom: '1px solid #ddd', padding: '6px 12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 16, borderRadius: '4px 4px 0 0',
            }}>
                <Toolbar items={toolbarItems} />
                <style>{`.toolbar-separator { display: inline-block; width: 1px; height: 28px; background: #ccc; margin: 0 4px; vertical-align: middle; }`}</style>
            </div>

            {/* Keyboard Shortcuts Tooltip */}
            <Tooltip
                target="#btn-shortcuts-help"
                visible={shortcutsTooltipVisible}
                onHiding={() => setShortcutsTooltipVisible(false)}
                hideOnOutsideClick
                position="bottom"
            >
                <div style={{ padding: '8px 4px', fontSize: 13, lineHeight: 1.6 }}>
                    <strong>Keyboard Shortcuts</strong>
                    <table style={{ borderCollapse: 'collapse', marginTop: 4 }}>
                        <tbody>
                            {hasPermission('Orders.Create') && <tr><td style={{ paddingRight: 12 }}><kbd>N</kbd></td><td>New Order</td></tr>}
                            <tr><td style={{ paddingRight: 12 }}><kbd>R</kbd></td><td>Refresh</td></tr>
                            {hasPermission('Orders.Delete') && <tr><td style={{ paddingRight: 12 }}><kbd>Del</kbd></td><td>Delete selected order</td></tr>}
                            <tr><td style={{ paddingRight: 12 }}><kbd>Esc</kbd></td><td>Deselect order</td></tr>
                        </tbody>
                    </table>
                </div>
            </Tooltip>

            {/* Result count and clear filters */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, color: '#666', marginBottom: 8 }}>
                <span>
                    {visibleRowCount === 0
                        ? 'No orders match your filters'
                        : `Showing ${visibleRowCount} order${visibleRowCount !== 1 ? 's' : ''}`}
                </span>
                {hasGridFilter && (
                    <Button
                        text="Clear Filters"
                        stylingMode="text"
                        onClick={() => {
                            gridRef.current?.instance()?.clearFilter();
                        }}
                    />
                )}
            </div>

            {/* Orders DataGrid */}
            <DataGrid
                ref={gridRef}
                dataSource={orders}
                keyExpr="id"
                showBorders
                columnAutoWidth
                width="100%"
                hoverStateEnabled
                onSelectionChanged={onSelectionChanged}
                onContentReady={(e) => {
                    const instance = e.component;
                    setVisibleRowCount(instance.totalCount() >= 0 ? instance.totalCount() : orders.length);
                    const filter = instance.getCombinedFilter();
                    setHasGridFilter(!!filter);
                }}
                noDataText={loading ? 'Loading...' : 'No orders match your filters'}
            >
                <Selection mode="single" />
                <Paging defaultPageSize={20} />
                <Sorting mode="multiple" />
                <HeaderFilter visible />
                <FilterRow visible />
                <Column dataField="id" caption="ID" width={70} sortOrder="desc" />
                <Column dataField="customerName" caption="Customer" />
                <Column dataField="orderType" caption="Type" width={100} />
                <Column dataField="currentStatus" caption="Status" width={130} cellRender={StatusBadge} />
                <Column dataField="lineItemCount" caption="Items" width={70} dataType="number" />
                <Column dataField="totalAmount" caption="Total" dataType="number" format="currency" width={100} />
                <Column dataField="createdAt" caption="Created" dataType="datetime" width={180} cellRender={({ value }) => formatDateTime(value)} />
                <Column dataField="updatedAt" caption="Updated" dataType="datetime" width={180} cellRender={({ value }) => formatDateTime(value)} />
            </DataGrid>

            {/* Edit Order Popover */}
            <Popover target="#btn-edit-order" visible={popoverType === 'edit-order'} onHiding={closePopover} shading={false} showTitle title="Edit Order" width={450}>
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <TextBox value={editForm.customerName} onValueChanged={(e) => setEditForm(f => ({ ...f, customerName: e.value }))} placeholder="Customer Name" label="Customer Name" labelMode="floating" />
                    <TextBox value={editForm.customerPhone} onValueChanged={(e) => setEditForm(f => ({ ...f, customerPhone: e.value }))} placeholder="Phone" label="Phone" labelMode="floating" />
                    <TextBox value={editForm.customerAddress} onValueChanged={(e) => setEditForm(f => ({ ...f, customerAddress: e.value }))} placeholder="Address" label="Address" labelMode="floating" />
                    <TextArea value={editForm.notes} onValueChanged={(e) => setEditForm(f => ({ ...f, notes: e.value }))} placeholder="Notes" label="Notes" labelMode="floating" height={60} />
                    <SelectBox items={ORDER_TYPES} value={editForm.orderType} onValueChanged={(e) => setEditForm(f => ({ ...f, orderType: e.value }))} label="Order Type" labelMode="floating" />
                    <NumberBox value={editForm.deliveryFee} onValueChanged={(e) => setEditForm(f => ({ ...f, deliveryFee: e.value }))} label="Delivery Fee" labelMode="floating" format="$ #,##0.00" min={0} />
                    <NumberBox value={editForm.taxAmount} onValueChanged={(e) => setEditForm(f => ({ ...f, taxAmount: e.value }))} label="Tax Amount" labelMode="floating" format="$ #,##0.00" min={0} />
                    <Button text={submitting ? 'Saving...' : 'Save Changes'} type="success" stylingMode="contained" onClick={handleEditSave} disabled={submitting} />
                </div>
            </Popover>

            {/* Delete Order Popover */}
            <Popover target="#btn-delete-order" visible={popoverType === 'delete-order'} onHiding={closePopover} shading={false} showTitle title="Delete Order" width={300}>
                <div style={{ padding: 12 }}>
                    <p style={{ margin: '0 0 12px' }}>Are you sure you want to delete Order #{selectedOrder?.id}? This will cancel the order.</p>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <Button text="Cancel" stylingMode="outlined" onClick={closePopover} />
                        <Button text={submitting ? 'Deleting...' : 'Delete'} type="danger" stylingMode="contained" onClick={handleDeleteConfirm} disabled={submitting} />
                    </div>
                </div>
            </Popover>

            {/* Change Status Popover */}
            <Popover target="#btn-change-status" visible={popoverType === 'change-status'} onHiding={closePopover} shading={false} showTitle title="Change Status" width={400}>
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
                    {targetStatusName === 'outfordelivery' && (
                        <TextBox
                            value={statusForm.notes}
                            onValueChanged={(e) => setStatusForm(f => ({ ...f, notes: e.value }))}
                            label="Driver / Vehicle Info"
                            labelMode="floating"
                            placeholder="e.g. Driver name, vehicle plate..."
                        />
                    )}
                    {targetStatusName === 'cancelled' && (
                        <TextArea
                            value={statusForm.notes}
                            onValueChanged={(e) => setStatusForm(f => ({ ...f, notes: e.value }))}
                            label="Cancellation Reason (required)"
                            labelMode="floating"
                            height={60}
                        />
                    )}
                    {targetStatusName === 'delivered' && (
                        <TextBox
                            value={statusForm.notes}
                            onValueChanged={(e) => setStatusForm(f => ({ ...f, notes: e.value }))}
                            label="Delivery Confirmation Notes"
                            labelMode="floating"
                            placeholder="e.g. Left at door, signed by..."
                        />
                    )}
                    {!['outfordelivery', 'cancelled', 'delivered'].includes(targetStatusName) && (
                        <TextBox
                            value={statusForm.notes}
                            onValueChanged={(e) => setStatusForm(f => ({ ...f, notes: e.value }))}
                            label="Notes (optional)"
                            labelMode="floating"
                        />
                    )}
                    <Button
                        text={submitting ? 'Saving...' : (targetStatusName === 'cancelled' ? 'Cancel Order' : 'Update Status')}
                        type={targetStatusName === 'cancelled' ? 'danger' : 'default'}
                        stylingMode="contained"
                        onClick={handleChangeStatus}
                        disabled={submitting || (targetStatusName === 'cancelled' && !statusForm.notes)}
                    />
                </div>
            </Popover>

            {/* Mark as Filled Popover */}
            <Popover target="#btn-mark-filled" visible={popoverType === 'mark-filled'} onHiding={closePopover} shading={false} showTitle title="Mark as Filled" width={300}>
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ margin: 0 }}>Mark Order #{selectedOrder?.id} as Ready/Filled?</p>
                    <TextBox value={filledNotes} onValueChanged={(e) => setFilledNotes(e.value)} label="Notes (optional)" labelMode="floating" />
                    <Button text={submitting ? 'Saving...' : 'Mark as Filled'} type="success" stylingMode="contained" onClick={handleMarkFilledConfirm} disabled={submitting} />
                </div>
            </Popover>

            {/* Assign User Popover */}
            <Popover target="#btn-assign-user" visible={popoverType === 'assign-user'} onHiding={closePopover} shading={false} showTitle title="Assign User" width={400}>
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
                        searchEnabled
                    />
                    <SelectBox
                        items={ASSIGNMENT_ROLES}
                        value={assignForm.role}
                        onValueChanged={(e) => setAssignForm(f => ({ ...f, role: e.value }))}
                        label="Role"
                        labelMode="floating"
                        placeholder="Select role..."
                    />
                    <Button text={submitting ? 'Assigning...' : 'Assign'} type="default" stylingMode="contained" onClick={handleAssignUser} disabled={submitting} />
                </div>
            </Popover>

            {/* Apply Discount Popover */}
            <Popover target="#btn-apply-discount" visible={popoverType === 'apply-discount'} onHiding={closePopover} shading={false} showTitle title="Apply Discount" width={400}>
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
                    <SelectBox items={DISCOUNT_TYPES} value={discountForm.discountType} onValueChanged={(e) => setDiscountForm(f => ({ ...f, discountType: e.value }))} label="Discount Type" labelMode="floating" />
                    <NumberBox value={discountForm.discountValue} onValueChanged={(e) => setDiscountForm(f => ({ ...f, discountValue: e.value }))} label="Discount Value" labelMode="floating" min={0} format={discountForm.discountType === 'Percentage' ? "#0'%'" : '$ #,##0.00'} />
                    <TextBox value={discountForm.reason} onValueChanged={(e) => setDiscountForm(f => ({ ...f, reason: e.value }))} label="Reason" labelMode="floating" />
                    <Button text={submitting ? 'Applying...' : 'Apply'} type="default" stylingMode="contained" onClick={handleApplyDiscount} disabled={submitting} />
                </div>
            </Popover>

            {/* Order History Panel */}
            <OrderHistoryPanel orderId={selectedOrder?.id} visible={historyVisible} onClose={() => setHistoryVisible(false)} />

            {/* Invoice Preview Popup */}
            <InvoicePreview order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />

            {/* Detail Panel */}
            <div style={{
                marginTop: 16, padding: selectedOrderDetail ? 20 : 24,
                border: '1px solid #ddd', borderTop: '3px solid #337ab7',
                background: '#fafbfc', borderRadius: '0 0 4px 4px',
            }}>
            {!selectedOrderDetail ? (
                <p style={{ color: '#999', margin: 0, textAlign: 'center', fontStyle: 'italic' }}>
                    Select an order from the grid above to view details.
                </p>
            ) : (
                <>
                    {/* Header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0 }}>Order #{selectedOrderDetail.id}</h3>
                        <StatusBadge
                            value={selectedOrderDetail.currentStatus?.name || 'Unknown'}
                            data={{ currentStatusColor: selectedOrderDetail.currentStatus?.color }}
                        />
                        <span style={{ color: '#666', fontWeight: 500 }}>{selectedOrderDetail.orderType}</span>
                        <span style={{ color: '#999', fontSize: 13 }}>
                            Created: {formatDateTime(selectedOrderDetail.createdAt)}
                        </span>
                    </div>

                    {/* Customer Info */}
                    <div style={{
                        display: 'flex', gap: 32, flexWrap: 'wrap', marginBottom: 16,
                        padding: '12px 16px', background: '#fff', border: '1px solid #e8e8e8', borderRadius: 4,
                    }}>
                        {selectedOrderDetail.customerName && <div><strong>Name:</strong> {selectedOrderDetail.customerName}</div>}
                        {selectedOrderDetail.customerPhone && <div><strong>Phone:</strong> {selectedOrderDetail.customerPhone}</div>}
                        {selectedOrderDetail.customerAddress && <div><strong>Address:</strong> {selectedOrderDetail.customerAddress}</div>}
                        {selectedOrderDetail.notes && <div style={{ flexBasis: '100%' }}><strong>Notes:</strong> {selectedOrderDetail.notes}</div>}
                    </div>

                    {/* Line Items */}
                    <div style={{ marginBottom: 16, background: '#fff', border: '1px solid #e8e8e8', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ padding: '8px 16px', background: '#f0f0f0', borderBottom: '1px solid #e8e8e8', fontWeight: 600, fontSize: 13, textTransform: 'uppercase', color: '#555' }}>
                            Line Items
                        </div>
                        <DataGrid dataSource={lineItems} keyExpr="id" showBorders={false} columnAutoWidth showColumnLines={false} rowAlternationEnabled>
                            <Paging enabled={false} />
                            <Column dataField="menuItemName" caption="Item" />
                            <Column dataField="variationName" caption="Variation" />
                            <Column dataField="quantity" caption="Qty" width={50} dataType="number" />
                            <Column dataField="unitPrice" caption="Price" dataType="number" format="currency" width={80} />
                            <Column dataField="sidesText" caption="Sides" />
                            <Column dataField="toppingsText" caption="Toppings" />
                            <Column dataField="discountSum" caption="Discounts" dataType="number" format="currency" width={90} />
                            <Column dataField="lineTotal" caption="Total" dataType="number" format="currency" width={90} />
                        </DataGrid>
                    </div>

                    {/* Bottom row: Totals, Status History, Assignments */}
                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                        {/* Totals */}
                        <div style={{ flex: '0 0 220px', background: '#fff', border: '1px solid #e8e8e8', borderRadius: 4, padding: 16 }}>
                            <h4 style={{ margin: '0 0 10px', fontSize: 13, textTransform: 'uppercase', color: '#666' }}>Totals</h4>
                            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                                <tbody>
                                    {[
                                        ['SubTotal', selectedOrderDetail.subTotal],
                                        ['Discounts', selectedOrderDetail.discountTotal],
                                        ['Tax', selectedOrderDetail.taxAmount],
                                        ['Delivery', selectedOrderDetail.deliveryFee],
                                    ].map(([label, val]) => (
                                        <tr key={label}>
                                            <td style={{ padding: '3px 0', color: '#555', fontSize: 13 }}>{label}:</td>
                                            <td style={{ textAlign: 'right', fontSize: 13 }}>${(val ?? 0).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                    <tr style={{ fontWeight: 700, borderTop: '2px solid #333' }}>
                                        <td style={{ paddingTop: 6 }}>Total:</td>
                                        <td style={{ textAlign: 'right', paddingTop: 6 }}>${(selectedOrderDetail.totalAmount ?? 0).toFixed(2)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Status History */}
                        <div style={{ flex: 1, minWidth: 240, background: '#fff', border: '1px solid #e8e8e8', borderRadius: 4, padding: 16 }}>
                            <h4 style={{ margin: '0 0 10px', fontSize: 13, textTransform: 'uppercase', color: '#666' }}>Status History</h4>
                            {statusHistory.length > 0 ? (
                                <div style={{ borderLeft: '3px solid #337ab7', paddingLeft: 12 }}>
                                    {statusHistory.slice(-5).map((sh, i) => (
                                        <div key={i} style={{ marginBottom: 6 }}>
                                            <span style={{ fontWeight: 600, fontSize: 13 }}>
                                                {sh.orderStatus?.name || `Status ${sh.orderStatusId}`}
                                            </span>
                                            <span style={{ fontSize: 12, color: '#888', marginLeft: 8 }}>
                                                {formatDateTime(sh.changedAt || sh.createdAt)}
                                            </span>
                                            {sh.notes && <div style={{ fontSize: 12, color: '#555', marginTop: 2 }}>{sh.notes}</div>}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p style={{ color: '#888', margin: 0, fontSize: 13 }}>No status history.</p>
                            )}
                        </div>

                        {/* Assignments */}
                        <div style={{ flex: '0 0 240px', background: '#fff', border: '1px solid #e8e8e8', borderRadius: 4, padding: 16 }}>
                            <h4 style={{ margin: '0 0 10px', fontSize: 13, textTransform: 'uppercase', color: '#666' }}>Assignments</h4>
                            {activeAssignments.length > 0 ? (
                                <div>
                                    {activeAssignments.map((a) => (
                                        <div key={a.id} style={{ marginBottom: 6, fontSize: 13, padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                                            <strong>{a.role || 'Unspecified'}</strong>: {a.userId}
                                            <div style={{ color: '#999', fontSize: 12 }}>
                                                {formatDateTime(a.assignedAt)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p style={{ color: '#888', margin: 0, fontSize: 13 }}>No active assignments.</p>
                            )}
                        </div>
                    </div>
                </>
            )}
            </div>
        </div>
    );
}
