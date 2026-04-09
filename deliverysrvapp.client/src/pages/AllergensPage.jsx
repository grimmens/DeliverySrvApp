import { useCallback, useEffect, useRef, useState } from 'react';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
    SearchPanel,
} from 'devextreme-react/data-grid';
import { getAllergens, createAllergen, updateAllergen, deleteAllergen } from '../api/menuApi';
import notify from 'devextreme/ui/notify';

export default function AllergensPage() {
    const [allergens, setAllergens] = useState([]);
    const [loading, setLoading] = useState(true);
    const gridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setAllergens(await getAllergens());
        } catch (e) {
            notify('Failed to load allergens: ' + e.message, 'error', 3000);
        } finally {
            setLoading(false);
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

    if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading...</div>;

    return (
        <div>
            <h2>Allergens</h2>
            <DataGrid
                ref={gridRef}
                dataSource={allergens}
                keyExpr="id"
                showBorders
                columnAutoWidth
                width="100%"
                noDataText="No allergens yet. Click the + button to add one."
                onRowInserting={onRowInserting}
                onRowUpdating={onRowUpdating}
                onRowRemoving={onRowRemoving}
            >
                <Paging defaultPageSize={20} />
                <HeaderFilter visible />
                <SearchPanel visible placeholder="Search allergens..." />
                <Editing
                    mode="row"
                    allowAdding
                    allowUpdating
                    allowDeleting
                    confirmDelete
                    texts={{ confirmDeleteMessage: 'Are you sure you want to delete this allergen?' }}
                />
                <Column type="buttons" width={100} />
                <Column dataField="name" caption="Name" validationRules={[{ type: 'required' }]} />
                <Column dataField="icon" caption="Icon" />
            </DataGrid>
        </div>
    );
}
