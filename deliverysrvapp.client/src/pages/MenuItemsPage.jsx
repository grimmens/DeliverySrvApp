import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import DataGrid, {
    Column,
    Editing,
    Paging,
    HeaderFilter,
    Lookup,
    MasterDetail,
    SearchPanel,
} from 'devextreme-react/data-grid';
import { Popup } from 'devextreme-react/popup';
import { Form, SimpleItem, GroupItem } from 'devextreme-react/form';
import {
    getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem,
    getToppings, getSides, getAllergens,
} from '../api/menuApi';
import notify from 'devextreme/ui/notify';

const categories = ['Pizza', 'Burger', 'Pasta', 'Salad', 'Drink', 'Dessert', 'Side', 'Other'];

function VariationsDetail({ data }) {
    const variations = data.data?.variations || [];
    return (
        <div style={{ padding: '10px 20px' }}>
            <h4 style={{ marginTop: 0 }}>Variations</h4>
            {variations.length === 0 ? (
                <p style={{ color: '#999' }}>No variations</p>
            ) : (
                <DataGrid dataSource={variations} keyExpr="id" showBorders columnAutoWidth>
                    <Column dataField="name" caption="Name" />
                    <Column dataField="priceAdjustment" caption="Price +/-" dataType="number" format="currency" />
                    <Column dataField="isAvailable" caption="Available" dataType="boolean" />
                </DataGrid>
            )}
            <h4>Toppings</h4>
            {(data.data?.menuItemToppings || []).length === 0 ? (
                <p style={{ color: '#999' }}>No toppings assigned</p>
            ) : (
                <DataGrid dataSource={data.data.menuItemToppings.map(mt => mt.topping)} keyExpr="id" showBorders columnAutoWidth>
                    <Column dataField="name" caption="Name" />
                    <Column dataField="price" caption="Price" dataType="number" format="currency" />
                </DataGrid>
            )}
            <h4>Sides</h4>
            {(data.data?.menuItemSides || []).length === 0 ? (
                <p style={{ color: '#999' }}>No sides assigned</p>
            ) : (
                <DataGrid dataSource={data.data.menuItemSides.map(ms => ms.side)} keyExpr="id" showBorders columnAutoWidth>
                    <Column dataField="name" caption="Name" />
                    <Column dataField="price" caption="Price" dataType="number" format="currency" />
                </DataGrid>
            )}
            <h4>Allergens</h4>
            {(data.data?.menuItemAllergens || []).length === 0 ? (
                <p style={{ color: '#999' }}>No allergens assigned</p>
            ) : (
                <DataGrid dataSource={data.data.menuItemAllergens.map(ma => ma.allergen)} keyExpr="id" showBorders columnAutoWidth>
                    <Column dataField="name" caption="Name" />
                    <Column dataField="icon" caption="Icon" />
                </DataGrid>
            )}
        </div>
    );
}

export default function MenuItemsPage() {
    const [items, setItems] = useState([]);
    const [toppings, setToppings] = useState([]);
    const [sides, setSides] = useState([]);
    const [allergens, setAllergens] = useState([]);
    const [popupVisible, setPopupVisible] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [formData, setFormData] = useState({});
    const [variations, setVariations] = useState([]);
    const [selectedToppingIds, setSelectedToppingIds] = useState([]);
    const [selectedSideIds, setSelectedSideIds] = useState([]);
    const [selectedAllergenIds, setSelectedAllergenIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [popupDirty, setPopupDirty] = useState(false);
    const gridRef = useRef(null);
    const variationsGridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const [menuItems, tops, sds, algs] = await Promise.all([
                getMenuItems(), getToppings(), getSides(), getAllergens(),
            ]);
            setItems(menuItems);
            setToppings(tops);
            setSides(sds);
            setAllergens(algs);
        } catch (e) {
            notify('Failed to load data: ' + e.message, 'error', 3000);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Warn on browser close/reload when popup has unsaved changes
    useEffect(() => {
        if (!popupDirty) return;
        const handler = (e) => {
            e.preventDefault();
        };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [popupDirty]);

    // Warn on React Router navigation when popup has unsaved changes
    const blocker = useBlocker(popupDirty);
    useEffect(() => {
        if (blocker.state === 'blocked') {
            if (window.confirm('You have unsaved changes. Are you sure you want to leave?')) {
                blocker.proceed();
            } else {
                blocker.reset();
            }
        }
    }, [blocker]);

    const openCreate = useCallback(() => {
        setEditingItem(null);
        setFormData({ name: '', description: '', basePrice: 0, category: '', isAvailable: true });
        setVariations([]);
        setSelectedToppingIds([]);
        setSelectedSideIds([]);
        setSelectedAllergenIds([]);
        setPopupDirty(false);
        setPopupVisible(true);
    }, []);

    const openEdit = useCallback((item) => {
        setEditingItem(item);
        setFormData({
            name: item.name,
            description: item.description || '',
            basePrice: item.basePrice,
            category: item.category || '',
            isAvailable: item.isAvailable,
        });
        setVariations((item.variations || []).map((v) => ({ ...v, _key: v.id || `v-${Date.now()}-${Math.random()}` })));
        setSelectedToppingIds((item.menuItemToppings || []).map(mt => mt.toppingId));
        setSelectedSideIds((item.menuItemSides || []).map(ms => ms.sideId));
        setSelectedAllergenIds((item.menuItemAllergens || []).map(ma => ma.allergenId));
        setPopupDirty(false);
        setPopupVisible(true);
    }, []);

    const onDelete = useCallback(async (e) => {
        e.cancel = (async () => {
            try {
                await deleteMenuItem(e.data.id);
                await load();
            } catch (err) {
                notify('Failed to delete: ' + err.message, 'error', 3000);
                throw err;
            }
        })();
    }, [load]);

    const handleSave = useCallback(async () => {
        const payload = {
            ...formData,
            variations: variations.map(v => ({
                name: v.name,
                priceAdjustment: v.priceAdjustment || 0,
                isAvailable: v.isAvailable ?? true,
            })),
            toppingIds: selectedToppingIds,
            sideIds: selectedSideIds,
            allergenIds: selectedAllergenIds,
        };

        try {
            if (editingItem) {
                await updateMenuItem(editingItem.id, payload);
            } else {
                await createMenuItem(payload);
            }
            setPopupDirty(false);
            setPopupVisible(false);
            await load();
            notify('Menu item saved', 'success', 2000);
        } catch (err) {
            notify('Failed to save: ' + err.message, 'error', 3000);
        }
    }, [formData, variations, selectedToppingIds, selectedSideIds, selectedAllergenIds, editingItem, load]);

    // Auto-collapse: when expanding a row, collapse the previously expanded one
    const onRowExpanding = useCallback((e) => {
        e.component.collapseAll(-1);
    }, []);

    if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading...</div>;

    return (
        <div>
            <h2>Menu Items</h2>

            <DataGrid
                ref={gridRef}
                dataSource={items}
                keyExpr="id"
                showBorders
                columnAutoWidth
                width="100%"
                hoverStateEnabled
                noDataText="No menu items yet. Click the + button to add one."
                onRowExpanding={onRowExpanding}
                onRowRemoving={onDelete}
            >
                <Paging defaultPageSize={20} />
                <HeaderFilter visible />
                <SearchPanel visible placeholder="Search menu items..." />
                <Editing
                    mode="row"
                    allowDeleting
                    confirmDelete
                    texts={{ confirmDeleteMessage: 'Are you sure you want to delete this menu item?' }}
                />
                <Column
                    type="buttons"
                    width={120}
                    buttons={[
                        { text: 'Edit', onClick: (e) => openEdit(e.row.data) },
                        'delete',
                    ]}
                />
                <Column dataField="name" caption="Name" />
                <Column dataField="category" caption="Category">
                    <Lookup dataSource={categories} />
                </Column>
                <Column dataField="basePrice" caption="Base Price" dataType="number" format="currency" />
                <Column dataField="isAvailable" caption="Available" dataType="boolean" />
                <Column
                    dataField="variations"
                    caption="Variations"
                    allowSorting={false}
                    allowFiltering={false}
                    cellRender={({ value }) => <span>{value?.length || 0}</span>}
                />
                <Column
                    dataField="menuItemToppings"
                    caption="Toppings"
                    allowSorting={false}
                    allowFiltering={false}
                    cellRender={({ value }) => <span>{value?.length || 0}</span>}
                />
                <Column
                    dataField="menuItemSides"
                    caption="Sides"
                    allowSorting={false}
                    allowFiltering={false}
                    cellRender={({ value }) => <span>{value?.length || 0}</span>}
                />
                <Column
                    dataField="menuItemAllergens"
                    caption="Allergens"
                    allowSorting={false}
                    allowFiltering={false}
                    cellRender={({ value }) => <span>{value?.length || 0}</span>}
                />
                <MasterDetail enabled component={VariationsDetail} />
            </DataGrid>

            <div style={{ marginTop: 10 }}>
                <button
                    onClick={openCreate}
                    style={{
                        padding: '8px 20px', background: '#337ab7', color: '#fff',
                        border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 14,
                    }}
                >
                    + Add Menu Item
                </button>
            </div>

            <Popup
                visible={popupVisible}
                onHiding={() => setPopupVisible(false)}
                title={editingItem ? 'Edit Menu Item' : 'New Menu Item'}
                width={750}
                height="auto"
                maxHeight="90vh"
                showCloseButton
                dragEnabled
            >
                <div style={{ padding: '0 10px 10px' }}>
                    <Form
                        formData={formData}
                        labelLocation="top"
                        onFieldDataChanged={(e) => {
                            setFormData(prev => ({ ...prev, [e.dataField]: e.value }));
                            setPopupDirty(true);
                        }}
                    >
                        <GroupItem colCount={2}>
                            <SimpleItem dataField="name" isRequired />
                            <SimpleItem
                                dataField="category"
                                editorType="dxSelectBox"
                                editorOptions={{
                                    items: categories,
                                    acceptCustomValue: true,
                                    searchEnabled: true,
                                }}
                            />
                        </GroupItem>
                        <SimpleItem
                            dataField="description"
                            editorType="dxTextArea"
                            editorOptions={{ height: 80 }}
                        />
                        <GroupItem colCount={2}>
                            <SimpleItem
                                dataField="basePrice"
                                editorType="dxNumberBox"
                                editorOptions={{ format: 'currency', min: 0, step: 0.5 }}
                                isRequired
                            />
                            <SimpleItem dataField="isAvailable" editorType="dxCheckBox" />
                        </GroupItem>
                    </Form>

                    <h4 style={{ marginBottom: 8 }}>Variations</h4>
                    <DataGrid
                        ref={variationsGridRef}
                        dataSource={variations}
                        keyExpr="_key"
                        showBorders
                        columnAutoWidth
                        repaintChangesOnly={false}
                        onSaved={(e) => {
                            e.changes.forEach((change) => {
                                if (change.type === 'insert') {
                                    setVariations(prev => [...prev, { ...change.data, _key: `v-${Date.now()}-${Math.random()}` }]);
                                } else if (change.type === 'update') {
                                    setVariations(prev => prev.map(v => v._key === change.key ? { ...v, ...change.data } : v));
                                } else if (change.type === 'remove') {
                                    setVariations(prev => prev.filter(v => v._key !== change.key));
                                }
                            });
                            setPopupDirty(true);
                        }}
                    >
                        <Editing mode="batch" allowAdding allowUpdating allowDeleting />
                        <Column dataField="name" caption="Name" />
                        <Column dataField="priceAdjustment" caption="Price +/-" dataType="number" format="currency" />
                        <Column dataField="isAvailable" caption="Available" dataType="boolean" defaultValue={true} />
                    </DataGrid>

                    <h4 style={{ margin: '15px 0 8px' }}>Available Toppings</h4>
                    <DataGrid
                        dataSource={toppings}
                        keyExpr="id"
                        showBorders
                        columnAutoWidth
                        selection={{ mode: 'multiple', showCheckBoxesMode: 'always' }}
                        selectedRowKeys={selectedToppingIds}
                        onSelectionChanged={(e) => { setSelectedToppingIds(e.selectedRowKeys); setPopupDirty(true); }}
                    >
                        <Column dataField="name" caption="Name" />
                        <Column dataField="price" caption="Price" dataType="number" format="currency" />
                    </DataGrid>

                    <h4 style={{ margin: '15px 0 8px' }}>Available Sides</h4>
                    <DataGrid
                        dataSource={sides}
                        keyExpr="id"
                        showBorders
                        columnAutoWidth
                        selection={{ mode: 'multiple', showCheckBoxesMode: 'always' }}
                        selectedRowKeys={selectedSideIds}
                        onSelectionChanged={(e) => { setSelectedSideIds(e.selectedRowKeys); setPopupDirty(true); }}
                    >
                        <Column dataField="name" caption="Name" />
                        <Column dataField="price" caption="Price" dataType="number" format="currency" />
                    </DataGrid>

                    <h4 style={{ margin: '15px 0 8px' }}>Allergens</h4>
                    <DataGrid
                        dataSource={allergens}
                        keyExpr="id"
                        showBorders
                        columnAutoWidth
                        selection={{ mode: 'multiple', showCheckBoxesMode: 'always' }}
                        selectedRowKeys={selectedAllergenIds}
                        onSelectionChanged={(e) => { setSelectedAllergenIds(e.selectedRowKeys); setPopupDirty(true); }}
                    >
                        <Column dataField="name" caption="Name" />
                        <Column dataField="icon" caption="Icon" />
                    </DataGrid>

                    <div style={{ marginTop: 20, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                        <button
                            onClick={() => setPopupVisible(false)}
                            style={{ padding: '8px 20px', borderRadius: 4, border: '1px solid #ccc', background: '#fff', cursor: 'pointer' }}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            style={{ padding: '8px 20px', borderRadius: 4, border: 'none', background: '#337ab7', color: '#fff', cursor: 'pointer' }}
                        >
                            Save
                        </button>
                    </div>
                </div>
            </Popup>
        </div>
    );
}
