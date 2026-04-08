import { useCallback, useEffect, useRef, useState } from 'react';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
} from 'devextreme-react/data-grid';
import { getAllergens, createAllergen, updateAllergen, deleteAllergen } from '../api/menuApi';
import notify from 'devextreme/ui/notify';

export default function AllergensPage() {
    const [allergens, setAllergens] = useState([]);
    const gridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setAllergens(await getAllergens());
        } catch (e) {
            notify('Failed to load allergens: ' + e.message, 'error', 3000);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const onRowInserting = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await createAllergen(e.data);
                await load();
            } catch (err) {
                notify('Failed to create allergen: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

    const onRowUpdating = useCallback(async (e) => {
        const merged = { ...e.oldData, ...e.newData };
        e.cancel = (async () => {
            try {
                await updateAllergen(merged.id, merged);
                await load();
            } catch (err) {
                notify('Failed to update allergen: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

    const onRowRemoving = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await deleteAllergen(e.data.id);
                await load();
            } catch (err) {
                notify('Failed to delete allergen: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

    return (
        <div>
            <h2>Allergens</h2>
            <DataGrid
                ref={gridRef}
                dataSource={allergens}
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
                <Column dataField="id" allowEditing={false} width={70} formItem={{ visible: false }} />
                <Column dataField="name" caption="Name">
                    <Column.ValidationRule type="required" />
                </Column>
                <Column dataField="icon" caption="Icon" />
            </DataGrid>
        </div>
    );
}
