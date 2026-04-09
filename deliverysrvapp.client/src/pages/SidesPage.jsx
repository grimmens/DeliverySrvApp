import { useCallback, useEffect, useRef, useState } from 'react';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
    SearchPanel,
} from 'devextreme-react/data-grid';
import { getSides, createSide, updateSide, deleteSide } from '../api/menuApi';
import { notifySuccess, notifyError } from '../utils/notify';

export default function SidesPage() {
    const [sides, setSides] = useState([]);
    const [loading, setLoading] = useState(true);
    const gridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setSides(await getSides());
        } catch (e) {
            notifyError('Failed to load sides: ' + e.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const onRowInserting = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await createSide(e.data);
                await load();
                notifySuccess('Side created successfully');
            } catch (err) {
                notifyError('Failed to create side: ' + err.message);
                throw err;
            }
        })();
    }, [load]);

    const onRowUpdating = useCallback(async (e) => {
        const merged = { ...e.oldData, ...e.newData };
        e.cancel = (async () => {
            try {
                await updateSide(merged.id, merged);
                await load();
                notifySuccess('Side updated successfully');
            } catch (err) {
                notifyError('Failed to update side: ' + err.message);
                throw err;
            }
        })();
    }, [load]);

    const onRowRemoving = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await deleteSide(e.data.id);
                await load();
                notifySuccess('Side deleted successfully');
            } catch (err) {
                notifyError('Failed to delete side: ' + err.message);
                throw err;
            }
        })();
    }, [load]);

    if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading...</div>;

    return (
        <div>
            <h2>Sides</h2>
            <DataGrid
                ref={gridRef}
                dataSource={sides}
                keyExpr="id"
                showBorders
                columnAutoWidth
                width="100%"
                noDataText="No sides yet. Click the + button to add one."
                onRowInserting={onRowInserting}
                onRowUpdating={onRowUpdating}
                onRowRemoving={onRowRemoving}
            >
                <Paging defaultPageSize={20} />
                <HeaderFilter visible />
                <SearchPanel visible placeholder="Search sides..." />
                <Editing
                    mode="row"
                    allowAdding
                    allowUpdating
                    allowDeleting
                    confirmDelete
                    texts={{ confirmDeleteMessage: 'Are you sure you want to delete this side?' }}
                />
                <Column type="buttons" width={100} />
                <Column dataField="name" caption="Name" validationRules={[{ type: 'required' }]} />
                <Column dataField="description" caption="Description" />
                <Column dataField="price" caption="Price" dataType="number" format={{ type: 'currency', precision: 2 }} validationRules={[{ type: 'required' }]} />
                <Column dataField="isAvailable" caption="Available" dataType="boolean" />
            </DataGrid>
        </div>
    );
}
