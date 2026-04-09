import { useCallback, useState } from 'react';
import { Popup } from 'devextreme-react/popup';
import DataGrid, { Column, Sorting } from 'devextreme-react/data-grid';
import { Button } from 'devextreme-react/button';
import { getOrderHistory } from '../api/orderApi';
import { formatDateTime } from '../utils/dateFormat';

const ACTION_ICONS = {
    Created: 'add',
    Edited: 'edit',
    StatusChanged: 'refresh',
    Assigned: 'user',
    Unassigned: 'user',
    DiscountApplied: 'percent',
    Deleted: 'trash',
};

function ActionCell({ data }) {
    const icon = ACTION_ICONS[data.action] || 'info';
    return (
        <span style={{ fontWeight: 600 }}>
            <i className={`dx-icon-${icon}`} style={{ marginRight: 6 }} />
            {data.action}
        </span>
    );
}

function DateCell({ value }) {
    return formatDateTime(value);
}

export default function OrderHistoryPanel({ orderId, visible, onClose }) {
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(false);

    const handleShowing = useCallback(() => {
        if (!orderId) return;
        setLoading(true);
        getOrderHistory(orderId)
            .then(setAuditLogs)
            .catch(() => setAuditLogs([]))
            .finally(() => setLoading(false));
    }, [orderId]);

    const handleHiding = useCallback(() => {
        setAuditLogs([]);
        onClose();
    }, [onClose]);

    return (
        <Popup
            visible={visible}
            onShowing={handleShowing}
            onHiding={handleHiding}
            title={`Order History - #${orderId || ''}`}
            width={600}
            height={500}
            showCloseButton={true}
            dragEnabled={true}
        >
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ flex: 1, overflow: 'auto' }}>
                    <DataGrid
                        dataSource={auditLogs}
                        showBorders
                        rowAlternationEnabled
                        columnAutoWidth
                        noDataText={loading ? 'Loading...' : 'No audit history found.'}
                        wordWrapEnabled
                    >
                        <Sorting mode="single" />
                        <Column
                            dataField="action"
                            caption="Action"
                            width={160}
                            cellRender={ActionCell}
                        />
                        <Column
                            dataField="details"
                            caption="Details"
                            cssClass="dx-word-wrap"
                        />
                        <Column
                            dataField="performedByUserId"
                            caption="Performed By"
                            width={140}
                        />
                        <Column
                            dataField="createdAt"
                            caption="Date"
                            width={170}
                            sortOrder="desc"
                            cellRender={DateCell}
                        />
                    </DataGrid>
                </div>
                <div style={{ textAlign: 'right', paddingTop: 10 }}>
                    <Button text="Close" stylingMode="outlined" onClick={onClose} />
                </div>
            </div>
        </Popup>
    );
}
