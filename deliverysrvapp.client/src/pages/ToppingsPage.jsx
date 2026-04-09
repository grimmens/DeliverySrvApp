import { useCallback, useEffect, useRef, useState } from 'react';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
    SearchPanel,
} from 'devextreme-react/data-grid';
import { getToppings, createTopping, updateTopping, deleteTopping } from '../api/menuApi';
import { notifySuccess, notifyError } from '../utils/notify';

export default function ToppingsPage() {
    const [toppings, setToppings] = useState([]);
    const [loading, setLoading] = useState(true);
    const gridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setToppings(await getToppings());
        } catch (e) {
            notifyError('Failed to load toppings: ' + e.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const onRowInserting = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await createTopping(e.data);
                await load();
                notifySuccess('Topping created successfully');
            } catch (err) {
                notifyError('Failed to create topping: ' + err.message);
                throw err;
            }
        })();
    }, [load]);

    const onRowUpdating = useCallback(async (e) => {
        const merged = { ...e.oldData, ...e.newData };
        e.cancel = (async () => {
            try {
                await updateTopping(merged.id, merged);
                await load();
                notifySuccess('Topping updated successfully');
            } catch (err) {
                notifyError('Failed to update topping: ' + err.message);
                throw err;
            }
        })();
    }, [load]);

    const onRowRemoving = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await deleteTopping(e.data.id);
                await load();
                notifySuccess('Topping deleted successfully');
            } catch (err) {
                notifyError('Failed to delete topping: ' + err.message);
                throw err;
            }
        })();
    }, [load]);

    if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading...</div>;

    return (
        <div>
            <h2>Toppings</h2>
            <DataGrid
                ref={gridRef}
                dataSource={toppings}
                keyExpr="id"
                showBorders
                columnAutoWidth
                width="100%"
                noDataText="No toppings yet. Click the + button to add one."
                onRowInserting={onRowInserting}
                onRowUpdating={onRowUpdating}
                onRowRemoving={onRowRemoving}
            >
                <Paging defaultPageSize={20} />
                <HeaderFilter visible />
                <SearchPanel visible placeholder="Search toppings..." />
                <Editing
                    mode="row"
                    allowAdding
                    allowUpdating
                    allowDeleting
                    confirmDelete
                    texts={{ confirmDeleteMessage: 'Are you sure you want to delete this topping?' }}
                />
                <Column type="buttons" width={100} />
                <Column dataField="name" caption="Name" />
                <Column dataField="price" caption="Price" dataType="number" format="currency" />
                <Column dataField="isAvailable" caption="Available" dataType="boolean" />
            </DataGrid>
        </div>
    );
}
