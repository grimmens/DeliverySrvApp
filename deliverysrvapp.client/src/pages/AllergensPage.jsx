import { useCallback, useEffect, useRef, useState } from 'react';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
    SearchPanel,
} from 'devextreme-react/data-grid';
import { getAllergens, createAllergen, updateAllergen, deleteAllergen } from '../api/menuApi';
import { notifySuccess, notifyError } from '../utils/notify';

export default function AllergensPage() {
    const [allergens, setAllergens] = useState([]);
    const [loading, setLoading] = useState(true);
    const gridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setAllergens(await getAllergens());
        } catch (e) {
            notifyError('Failed to load allergens: ' + e.message);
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
                notifySuccess('Allergen created successfully');
            } catch (err) {
                notifyError('Failed to create allergen: ' + err.message);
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
                notifySuccess('Allergen updated successfully');
            } catch (err) {
                notifyError('Failed to update allergen: ' + err.message);
                throw err;
            }
        })();
    }, [load]);

    const onRowRemoving = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await deleteAllergen(e.data.id);
                await load();
                notifySuccess('Allergen deleted successfully');
            } catch (err) {
                notifyError('Failed to delete allergen: ' + err.message);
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
