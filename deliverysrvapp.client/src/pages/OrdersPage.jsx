import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DataGrid, {
    Column,
    Paging,
    HeaderFilter,
    Sorting,
    FilterRow,
} from 'devextreme-react/data-grid';
import { SelectBox } from 'devextreme-react/select-box';
import { DateBox } from 'devextreme-react/date-box';
import { Button } from 'devextreme-react/button';
import { getOrders, getOrderStatuses } from '../api/orderApi';
import { useAuth } from '../auth/AuthContext';
import notify from 'devextreme/ui/notify';
import { formatDateTime } from '../utils/dateFormat';

const orderTypes = ['Delivery', 'Pickup', 'DineIn'];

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

export default function OrdersPage() {
    const navigate = useNavigate();
    const { hasPermission } = useAuth();
    const [orders, setOrders] = useState([]);
    const [statuses, setStatuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState(null);
    const [filterOrderType, setFilterOrderType] = useState(null);
    const [filterFrom, setFilterFrom] = useState(null);
    const [filterTo, setFilterTo] = useState(null);
    const gridRef = useRef(null);

    const load = useCallback(async (statusId, orderType, from, to) => {
        try {
            setLoading(true);
            const params = {};
            if (statusId) params.status = statusId;
            if (orderType) params.orderType = orderType;
            if (from) params.from = from.toISOString();
            if (to) params.to = to.toISOString();
            setOrders(await getOrders(Object.keys(params).length ? params : undefined));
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

    // Initial load
    useEffect(() => {
        load(filterStatus, filterOrderType, filterFrom, filterTo);
        loadStatuses();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Reload when filters change
    useEffect(() => {
        load(filterStatus, filterOrderType, filterFrom, filterTo);
    }, [filterStatus, filterOrderType, filterFrom, filterTo, load]);

    // Auto-refresh every 30 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            load(filterStatus, filterOrderType, filterFrom, filterTo);
        }, 30000);
        return () => clearInterval(interval);
    }, [filterStatus, filterOrderType, filterFrom, filterTo, load]);

    const onRowClick = useCallback((e) => {
        if (e.rowType === 'data') {
            navigate(`/orders/${e.data.id}`);
        }
    }, [navigate]);

    if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading...</div>;

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 }}>
                <h2 style={{ margin: 0 }}>Orders</h2>
                {hasPermission('Orders.Create') && (
                    <Button
                        text="+ New Order"
                        type="default"
                        stylingMode="contained"
                        onClick={() => navigate('/orders/new')}
                    />
                )}
            </div>

            <div style={{ display: 'flex', gap: 12, marginBottom: 15, flexWrap: 'wrap', alignItems: 'center' }}>
                <SelectBox
                    placeholder="Filter by status"
                    items={statuses}
                    displayExpr="name"
                    valueExpr="id"
                    value={filterStatus}
                    onValueChanged={(e) => setFilterStatus(e.value)}
                    showClearButton
                    width={180}
                />
                <SelectBox
                    placeholder="Filter by type"
                    items={orderTypes}
                    value={filterOrderType}
                    onValueChanged={(e) => setFilterOrderType(e.value)}
                    showClearButton
                    width={160}
                />
                <DateBox
                    placeholder="From date"
                    type="datetime"
                    value={filterFrom}
                    onValueChanged={(e) => setFilterFrom(e.value)}
                    showClearButton
                    width={200}
                />
                <DateBox
                    placeholder="To date"
                    type="datetime"
                    value={filterTo}
                    onValueChanged={(e) => setFilterTo(e.value)}
                    showClearButton
                    width={200}
                />
                {(filterStatus || filterOrderType || filterFrom || filterTo) && (
                    <Button
                        text="Clear Filters"
                        stylingMode="text"
                        onClick={() => {
                            setFilterStatus(null);
                            setFilterOrderType(null);
                            setFilterFrom(null);
                            setFilterTo(null);
                        }}
                    />
                )}
            </div>

            <div style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>
                {orders.length === 0
                    ? 'No orders match your filters'
                    : `Showing ${orders.length} order${orders.length !== 1 ? 's' : ''}`}
            </div>

            <DataGrid
                ref={gridRef}
                dataSource={orders}
                keyExpr="id"
                showBorders
                columnAutoWidth
                hoverStateEnabled
                noDataText="No orders match your filters."
                onRowClick={onRowClick}
                style={{ cursor: 'pointer' }}
            >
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
                    width={180}
                    cellRender={({ value }) => formatDateTime(value)}
                />
                <Column
                    dataField="updatedAt"
                    caption="Updated"
                    dataType="datetime"
                    width={180}
                    cellRender={({ value }) => formatDateTime(value)}
                />
            </DataGrid>
        </div>
    );
}
