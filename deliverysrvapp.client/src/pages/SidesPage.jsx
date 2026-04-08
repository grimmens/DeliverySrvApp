import { useCallback, useEffect, useRef, useState } from 'react';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
} from 'devextreme-react/data-grid';
import { getSides, createSide, updateSide, deleteSide } from '../api/menuApi';
import notify from 'devextreme/ui/notify';

export default function SidesPage() {
    const [sides, setSides] = useState([]);
    const gridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setSides(await getSides());
        } catch (e) {
            notify('Failed to load sides: ' + e.message, 'error', 3000);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const onRowInserting = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await createSide(e.data);
                await load();
            } catch (err) {
                notify('Failed to create side: ' + err.message, 'error', 3000);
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
            } catch (err) {
                notify('Failed to update side: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

    const onRowRemoving = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await deleteSide(e.data.id);
                await load();
            } catch (err) {
                notify('Failed to delete side: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

    return (
        <div>
            <h2>Sides</h2>
            <DataGrid
                ref={gridRef}
                dataSource={sides}
                keyExpr="id"
                showBorders
                columnAutoWidth
                onRowInserting={onRowInserting}
                onRowUpdating={onRowUpdating}
                onRowRemoving={onRowRemoving}
            >
                <Paging defaultPageSize={20} />
                <HeaderFilter visible />
                <Editing
                    mode="row"
                    allowAdding
                    allowUpdating
                    allowDeleting
                />
                <Column dataField="id" caption="ID" allowEditing={false} width={70} formItem={{ visible: false }} />
                <Column dataField="name" caption="Name">
                    <Column.ValidationRule type="required" />
                </Column>
                <Column dataField="description" caption="Description" />
                <Column dataField="price" caption="Price" dataType="number" format={{ type: 'currency', precision: 2 }}>
                    <Column.ValidationRule type="required" />
                </Column>
                <Column dataField="isAvailable" caption="Available" dataType="boolean" />
            </DataGrid>
        </div>
    );
}
