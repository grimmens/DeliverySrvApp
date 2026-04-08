import { useCallback, useEffect, useRef, useState } from 'react';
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
    const gridRef = useRef(null);
    const variationsGridRef = useRef(null);

    const load = useCallback(async () => {
        try {
            const [menuItems, tops, sds, algs] = await Promise.all([
                getMenuItems(), getToppings(), getSides(), getAllergens(),
            ]);
            setItems(menuItems);
            setToppings(tops);
            setSides(sds);
            setAllergens(algs);
        } catch (e) {
            notify('Failed to load data: ' + e.message, 'error', 3000);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const openCreate = useCallback(() => {
        setEditingItem(null);
        setFormData({ name: '', description: '', basePrice: 0, category: '', isAvailable: true });
        setVariations([]);
        setSelectedToppingIds([]);
        setSelectedSideIds([]);
        setSelectedAllergenIds([]);
        setPopupVisible(true);
    }, []);

    const openEdit = useCallback(() => {
        if (!selectedItem) {
            notify('Please select a menu item first', 'warning', 2000);
            return;
        }
        setEditingItem(selectedItem);
        setFormData({
            name: selectedItem.name,
            description: selectedItem.description || '',
            basePrice: selectedItem.basePrice,
            category: selectedItem.category || '',
            isAvailable: selectedItem.isAvailable,
        });
        setVariations((selectedItem.variations || []).map((v) => ({ ...v, _key: v.id || `v-${Date.now()}-${Math.random()}` })));
        setSelectedToppingIds((selectedItem.menuItemToppings || []).map(mt => mt.toppingId));
        setSelectedSideIds((selectedItem.menuItemSides || []).map(ms => ms.sideId));
        setSelectedAllergenIds((selectedItem.menuItemAllergens || []).map(ma => ma.allergenId));
        setPopupVisible(true);
    }, [selectedItem]);

    const handleDelete = useCallback(async () => {
        if (!selectedItem) {
            notify('Please select a menu item first', 'warning', 2000);
            return;
        }
        if (!window.confirm(`Delete "${selectedItem.name}"?`)) return;
        try {
            await deleteMenuItem(selectedItem.id);
            setSelectedItem(null);
            await load();
            notify('Menu item deleted', 'success', 2000);
        } catch (err) {
            notify('Failed to delete: ' + err.message, 'error', 3000);
        }
    }, [selectedItem, load]);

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
            setPopupVisible(false);
            await load();
            notify('Menu item saved', 'success', 2000);
        } catch (err) {
            notify('Failed to save: ' + err.message, 'error', 3000);
        }
    }, [formData, variations, selectedToppingIds, selectedSideIds, selectedAllergenIds, editingItem, load]);

    const onSelectionChanged = useCallback((e) => {
        setSelectedItem(e.selectedRowsData[0] || null);
    }, []);

    // Auto-collapse: when expanding a row, collapse the previously expanded one
    const onRowExpanding = useCallback((e) => {
        e.component.collapseAll(-1);
    }, []);

    return (
        <div>
            <h2>Menu Items</h2>

            <Toolbar style={{ marginBottom: 12 }}>
                <ToolbarItem location="before" widget="dxButton" options={{
                    icon: 'add', text: 'New Item', type: 'default', stylingMode: 'contained',
                    onClick: openCreate,
                }} />
                <ToolbarItem location="before" widget="dxButton" options={{
                    icon: 'edit', text: 'Edit', stylingMode: 'outlined',
                    onClick: openEdit,
                }} />
                <ToolbarItem location="before" widget="dxButton" options={{
                    icon: 'trash', text: 'Delete', type: 'danger', stylingMode: 'outlined',
                    onClick: handleDelete,
                }} />
            </Toolbar>

            <DataGrid
                ref={gridRef}
                dataSource={items}
                keyExpr="id"
                showBorders
                columnAutoWidth
                width="100%"
                hoverStateEnabled
                onSelectionChanged={onSelectionChanged}
                onRowExpanding={onRowExpanding}
            >
                <Paging defaultPageSize={20} />
                <HeaderFilter visible />
                <SearchPanel visible placeholder="Search menu items..." />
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
                        onSelectionChanged={(e) => setSelectedToppingIds(e.selectedRowKeys)}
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
                        onSelectionChanged={(e) => setSelectedSideIds(e.selectedRowKeys)}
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
                        onSelectionChanged={(e) => setSelectedAllergenIds(e.selectedRowKeys)}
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
