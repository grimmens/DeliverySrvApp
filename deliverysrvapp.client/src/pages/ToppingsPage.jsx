import { useCallback, useEffect, useRef, useState } from 'react';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
    SearchPanel,
} from 'devextreme-react/data-grid';
import { getToppings, createTopping, updateTopping, deleteTopping } from '../api/menuApi';
import notify from 'devextreme/ui/notify';

export default function ToppingsPage() {
    const [toppings, setToppings] = useState([]);
    const gridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setToppings(await getToppings());
        } catch (e) {
            notify('Failed to load toppings: ' + e.message, 'error', 3000);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const onRowInserting = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await createTopping(e.data);
                await load();
            } catch (err) {
                notify('Failed to create topping: ' + err.message, 'error', 3000);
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
            } catch (err) {
                notify('Failed to update topping: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

    const onRowRemoving = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await deleteTopping(e.data.id);
                await load();
            } catch (err) {
                notify('Failed to delete topping: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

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
                />
                <Column type="buttons" width={100} />
                <Column dataField="name" caption="Name" />
                <Column dataField="price" caption="Price" dataType="number" format="currency" />
                <Column dataField="isAvailable" caption="Available" dataType="boolean" />
            </DataGrid>
        </div>
    );
}
