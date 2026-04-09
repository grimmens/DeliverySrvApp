import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useBlocker } from 'react-router-dom';
import { TextBox } from 'devextreme-react/text-box';
import { TextArea } from 'devextreme-react/text-area';
import { RadioGroup } from 'devextreme-react/radio-group';
import { NumberBox } from 'devextreme-react/number-box';
import { Button } from 'devextreme-react/button';
import { Popup } from 'devextreme-react/popup';
import { CheckBox } from 'devextreme-react/check-box';
import DataGrid, { Column, SearchPanel, Selection } from 'devextreme-react/data-grid';
import notify from 'devextreme/ui/notify';
import { getMenuItems, getSides, getToppings } from '../api/menuApi';
import { createOrder } from '../api/orderApi';

const ORDER_TYPES = ['Delivery', 'Pickup', 'DineIn'];
const TAX_RATE = 0.08;
const DELIVERY_FEE = 5.00;

export default function NewOrderPage() {
    const navigate = useNavigate();

    // Customer info
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [notes, setNotes] = useState('');
    const [orderType, setOrderType] = useState('Pickup');

    // Validation
    const [submitted, setSubmitted] = useState(false);

    // Line items
    const [lineItems, setLineItems] = useState([]);

    // Reference data
    const [menuItems, setMenuItems] = useState([]);
    const [allSides, setAllSides] = useState([]);
    const [allToppings, setAllToppings] = useState([]);

    // Add item popup state
    const [popupVisible, setPopupVisible] = useState(false);
    const [selectedMenuItem, setSelectedMenuItem] = useState(null);
    const [selectedVariationId, setSelectedVariationId] = useState(null);
    const [selectedSides, setSelectedSides] = useState({});
    const [selectedToppingIds, setSelectedToppingIds] = useState([]);
    const [itemQuantity, setItemQuantity] = useState(1);

    const [submitting, setSubmitting] = useState(false);

    // Validation helpers
    const validationErrors = useMemo(() => {
        const errors = {};
        if (!customerName.trim()) errors.customerName = 'Customer name is required';
        if (orderType === 'Delivery' && !customerAddress.trim()) errors.customerAddress = 'Delivery address is required';
        if (customerPhone.trim() && (customerPhone.replace(/\D/g, '').length < 7)) errors.customerPhone = 'Phone number must have at least 7 digits';
        if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) errors.customerEmail = 'Please enter a valid email address';
        return errors;
    }, [customerName, customerPhone, customerEmail, customerAddress, orderType]);

    useEffect(() => {
        Promise.all([getMenuItems(), getSides(), getToppings()])
            .then(([items, s, t]) => {
                setMenuItems(items.filter(i => i.isAvailable));
                setAllSides(s.filter(si => si.isAvailable));
                setAllToppings(t.filter(tp => tp.isAvailable));
            })
            .catch(e => notify('Failed to load menu data: ' + e.message, 'error', 3000));
    }, []);

    // Warn on browser close/reload when order has items
    useEffect(() => {
        if (lineItems.length === 0) return;
        const handler = (e) => {
            e.preventDefault();
        };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [lineItems.length]);

    // Warn on React Router navigation when order has items
    const blocker = useBlocker(lineItems.length > 0);
    useEffect(() => {
        if (blocker.state === 'blocked') {
            if (window.confirm('You have unsaved order items. Are you sure you want to leave?')) {
                blocker.proceed();
            } else {
                blocker.reset();
            }
        }
    }, [blocker]);

    // Sides available for the selected menu item
    const availableSides = useMemo(() => {
        if (!selectedMenuItem) return [];
        const itemSideIds = (selectedMenuItem.menuItemSides || []).map(s => s.sideId);
        return allSides.filter(s => itemSideIds.includes(s.id));
    }, [selectedMenuItem, allSides]);

    // Toppings available for the selected menu item
    const availableToppings = useMemo(() => {
        if (!selectedMenuItem) return [];
        const itemToppingIds = (selectedMenuItem.menuItemToppings || []).map(t => t.toppingId);
        return allToppings.filter(t => itemToppingIds.includes(t.id));
    }, [selectedMenuItem, allToppings]);

    const openAddItemPopup = useCallback(() => {
        setSelectedMenuItem(null);
        setSelectedVariationId(null);
        setSelectedSides({});
        setSelectedToppingIds([]);
        setItemQuantity(1);
        setPopupVisible(true);
    }, []);

    const onMenuItemSelected = useCallback((e) => {
        if (e.selectedRowsData && e.selectedRowsData.length > 0) {
            const item = e.selectedRowsData[0];
            setSelectedMenuItem(item);
            setSelectedVariationId(null);
            setSelectedSides({});
            setSelectedToppingIds([]);
            // Auto-select first variation if only one
            if (item.variations && item.variations.length === 1) {
                setSelectedVariationId(item.variations[0].id);
            }
        }
    }, []);

    const toggleTopping = useCallback((toppingId) => {
        setSelectedToppingIds(prev =>
            prev.includes(toppingId)
                ? prev.filter(id => id !== toppingId)
                : [...prev, toppingId]
        );
    }, []);

    const setSideQuantity = useCallback((sideId, qty) => {
        setSelectedSides(prev => {
            const next = { ...prev };
            if (qty <= 0) {
                delete next[sideId];
            } else {
                next[sideId] = qty;
            }
            return next;
        });
    }, []);

    const toggleSide = useCallback((sideId, checked) => {
        setSelectedSides(prev => {
            const next = { ...prev };
            if (checked) {
                next[sideId] = 1;
            } else {
                delete next[sideId];
            }
            return next;
        });
    }, []);

    const confirmAddItem = useCallback(() => {
        if (!selectedMenuItem) return;

        const variation = selectedMenuItem.variations?.find(v => v.id === selectedVariationId);
        const unitPrice = selectedMenuItem.basePrice + (variation?.priceAdjustment || 0);

        const sidesForItem = Object.entries(selectedSides).map(([sideId, qty]) => {
            const side = allSides.find(s => s.id === Number(sideId));
            return { sideId: Number(sideId), quantity: qty, name: side?.name || '', price: side?.price || 0 };
        });

        const toppingsForItem = selectedToppingIds.map(id => {
            const topping = allToppings.find(t => t.id === id);
            return { toppingId: id, name: topping?.name || '', price: topping?.price || 0 };
        });

        const sidesTotal = sidesForItem.reduce((sum, s) => sum + s.price * s.quantity, 0);
        const toppingsTotal = toppingsForItem.reduce((sum, t) => sum + t.price, 0);

        const newItem = {
            key: Date.now() + Math.random(),
            menuItemId: selectedMenuItem.id,
            menuItemName: selectedMenuItem.name,
            variationId: selectedVariationId,
            variationName: variation?.name || null,
            quantity: itemQuantity,
            unitPrice,
            sidesTotal,
            toppingsTotal,
            sides: sidesForItem,
            toppings: toppingsForItem,
            specialInstructions: '',
        };

        setLineItems(prev => [...prev, newItem]);
        setPopupVisible(false);
    }, [selectedMenuItem, selectedVariationId, selectedSides, selectedToppingIds, itemQuantity, allSides, allToppings]);

    const updateLineItemQty = useCallback((key, delta) => {
        setLineItems(prev => prev.map(item => {
            if (item.key !== key) return item;
            const newQty = Math.max(1, item.quantity + delta);
            return { ...item, quantity: newQty };
        }));
    }, []);

    const removeLineItem = useCallback((key) => {
        setLineItems(prev => prev.filter(item => item.key !== key));
    }, []);

    const updateSpecialInstructions = useCallback((key, value) => {
        setLineItems(prev => prev.map(item =>
            item.key === key ? { ...item, specialInstructions: value } : item
        ));
    }, []);

    const lineItemTotal = useCallback((item) => {
        return (item.unitPrice + item.sidesTotal + item.toppingsTotal) * item.quantity;
    }, []);

    const subTotal = useMemo(() =>
        lineItems.reduce((sum, item) => sum + lineItemTotal(item), 0),
        [lineItems, lineItemTotal]
    );
    const taxAmount = useMemo(() => +(subTotal * TAX_RATE).toFixed(2), [subTotal]);
    const deliveryFee = orderType === 'Delivery' ? DELIVERY_FEE : 0;
    const total = useMemo(() => +(subTotal + taxAmount + deliveryFee).toFixed(2), [subTotal, taxAmount, deliveryFee]);

    const handleSubmit = useCallback(async () => {
        setSubmitted(true);

        if (lineItems.length === 0) {
            notify('Please add at least one item to the order.', 'warning', 3000);
            return;
        }
        if (Object.keys(validationErrors).length > 0) {
            notify('Please fix the errors in the form.', 'warning', 3000);
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                customerName: customerName.trim(),
                customerPhone: customerPhone.trim(),
                customerAddress: customerAddress.trim(),
                notes: notes.trim(),
                orderType,
                deliveryFee,
                taxAmount,
                lineItems: lineItems.map(item => ({
                    menuItemId: item.menuItemId,
                    variationId: item.variationId,
                    quantity: item.quantity,
                    specialInstructions: item.specialInstructions || null,
                    sides: item.sides.map(s => ({ sideId: s.sideId, quantity: s.quantity })),
                    toppingIds: item.toppings.map(t => t.toppingId),
                })),
            };

            const created = await createOrder(payload);
            notify('Order created successfully!', 'success', 2000);
            navigate(`/orders/${created.id}`);
        } catch (e) {
            notify('Failed to create order: ' + e.message, 'error', 4000);
        } finally {
            setSubmitting(false);
        }
    }, [lineItems, customerName, customerPhone, customerEmail, customerAddress, notes, orderType, deliveryFee, taxAmount, navigate, validationErrors]);

    return (
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
            <h2>New Order</h2>

            {/* Order Type */}
            <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>Order Type</label>
                <RadioGroup
                    items={ORDER_TYPES}
                    value={orderType}
                    layout="horizontal"
                    onValueChanged={e => setOrderType(e.value)}
                />
            </div>

            {/* Customer Info */}
            <div style={sectionStyle}>
                <h3 style={sectionTitleStyle}>Customer Information</h3>
                <div style={fieldRow}>
                    <div style={fieldStyle}>
                        <label style={labelStyle}>Name *</label>
                        <TextBox value={customerName} onValueChanged={e => setCustomerName(e.value)} placeholder="Customer name" isValid={!(submitted && validationErrors.customerName)} />
                        {submitted && validationErrors.customerName && <div style={errorStyle}>{validationErrors.customerName}</div>}
                    </div>
                    <div style={fieldStyle}>
                        <label style={labelStyle}>Phone</label>
                        <TextBox value={customerPhone} onValueChanged={e => setCustomerPhone(e.value)} placeholder="Phone number" isValid={!(submitted && validationErrors.customerPhone)} />
                        {submitted && validationErrors.customerPhone && <div style={errorStyle}>{validationErrors.customerPhone}</div>}
                    </div>
                </div>
                <div style={fieldRow}>
                    <div style={fieldStyle}>
                        <label style={labelStyle}>Email</label>
                        <TextBox value={customerEmail} onValueChanged={e => setCustomerEmail(e.value)} placeholder="Email address" mode="email" isValid={!(submitted && validationErrors.customerEmail)} />
                        {submitted && validationErrors.customerEmail && <div style={errorStyle}>{validationErrors.customerEmail}</div>}
                    </div>
                </div>
                {orderType === 'Delivery' && (
                    <div style={{ marginTop: 10 }}>
                        <label style={labelStyle}>Delivery Address *</label>
                        <TextBox value={customerAddress} onValueChanged={e => setCustomerAddress(e.value)} placeholder="Delivery address" isValid={!(submitted && validationErrors.customerAddress)} />
                        {submitted && validationErrors.customerAddress && <div style={errorStyle}>{validationErrors.customerAddress}</div>}
                    </div>
                )}
                <div style={{ marginTop: 10 }}>
                    <label style={labelStyle}>Notes</label>
                    <TextArea value={notes} onValueChanged={e => setNotes(e.value)} placeholder="Order notes" height={60} />
                </div>
            </div>

            {/* Line Items */}
            <div style={sectionStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={sectionTitleStyle}>Order Items</h3>
                    <Button text="+ Add Item" type="default" onClick={openAddItemPopup} />
                </div>

                {lineItems.length === 0 && (
                    <p style={{ color: '#999', fontStyle: 'italic' }}>No items added yet. Click "Add Item" to start.</p>
                )}

                {lineItems.map(item => (
                    <div key={item.key} style={lineItemStyle}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ flex: 1 }}>
                                <strong>{item.menuItemName}</strong>
                                {item.variationName && <span style={{ color: '#666' }}> ({item.variationName})</span>}
                                <span style={{ color: '#888', marginLeft: 8 }}>${item.unitPrice.toFixed(2)} ea</span>
                                {item.sides.length > 0 && (
                                    <div style={subDetailStyle}>
                                        Sides: {item.sides.map(s => `${s.name}${s.quantity > 1 ? ` x${s.quantity}` : ''}`).join(', ')}
                                    </div>
                                )}
                                {item.toppings.length > 0 && (
                                    <div style={subDetailStyle}>
                                        Toppings: {item.toppings.map(t => t.name).join(', ')}
                                    </div>
                                )}
                            </div>
                            <div style={{ textAlign: 'right', minWidth: 120 }}>
                                <div style={{ fontWeight: 600, marginBottom: 4 }}>${lineItemTotal(item).toFixed(2)}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                                    <Button icon="minus" stylingMode="outlined" onClick={() => updateLineItemQty(item.key, -1)} hint="Decrease" elementAttr={{ style: 'min-width:30px' }} />
                                    <span style={{ minWidth: 24, textAlign: 'center' }}>{item.quantity}</span>
                                    <Button icon="plus" stylingMode="outlined" onClick={() => updateLineItemQty(item.key, 1)} hint="Increase" />
                                    <Button icon="trash" stylingMode="text" onClick={() => removeLineItem(item.key)} hint="Remove" />
                                </div>
                            </div>
                        </div>
                        <div style={{ marginTop: 6 }}>
                            <TextBox
                                value={item.specialInstructions}
                                onValueChanged={e => updateSpecialInstructions(item.key, e.value)}
                                placeholder="Special instructions..."
                                stylingMode="underlined"
                            />
                        </div>
                    </div>
                ))}
            </div>

            {/* Order Summary */}
            <div style={sectionStyle}>
                <h3 style={sectionTitleStyle}>Order Summary</h3>
                <div style={summaryRow}><span>Subtotal</span><span>${subTotal.toFixed(2)}</span></div>
                <div style={summaryRow}><span>Tax ({(TAX_RATE * 100).toFixed(0)}%)</span><span>${taxAmount.toFixed(2)}</span></div>
                {orderType === 'Delivery' && (
                    <div style={summaryRow}><span>Delivery Fee</span><span>${deliveryFee.toFixed(2)}</span></div>
                )}
                <div style={{ ...summaryRow, fontWeight: 700, fontSize: 18, borderTop: '2px solid #333', paddingTop: 8, marginTop: 4 }}>
                    <span>Total</span><span>${total.toFixed(2)}</span>
                </div>
            </div>

            {/* Submit */}
            <div style={{ display: 'flex', gap: 10, marginTop: 20, marginBottom: 40 }}>
                <Button
                    text={submitting ? 'Submitting...' : 'Place Order'}
                    type="success"
                    width={180}
                    height={44}
                    disabled={submitting || lineItems.length === 0}
                    onClick={handleSubmit}
                />
                <Button
                    text="Cancel"
                    stylingMode="outlined"
                    onClick={() => navigate('/orders')}
                />
            </div>

            {/* Add Item Popup */}
            <Popup
                visible={popupVisible}
                onHiding={() => setPopupVisible(false)}
                title="Add Menu Item"
                width={700}
                height="auto"
                maxHeight="85vh"
                showCloseButton
                dragEnabled={false}
            >
                <div style={{ padding: 10 }}>
                    {!selectedMenuItem ? (
                        <DataGrid
                            dataSource={menuItems}
                            keyExpr="id"
                            showBorders
                            columnAutoWidth
                            hoverStateEnabled
                            height={350}
                            onSelectionChanged={onMenuItemSelected}
                        >
                            <SearchPanel visible placeholder="Search menu items..." />
                            <Selection mode="single" />
                            <Column dataField="name" caption="Name" />
                            <Column dataField="category" caption="Category" width={100} />
                            <Column dataField="basePrice" caption="Price" width={80} format="currency" />
                        </DataGrid>
                    ) : (
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 15 }}>
                                <Button icon="back" stylingMode="text" onClick={() => setSelectedMenuItem(null)} hint="Back to menu" />
                                <h3 style={{ margin: 0 }}>{selectedMenuItem.name}</h3>
                                <span style={{ color: '#888' }}>${selectedMenuItem.basePrice.toFixed(2)}</span>
                            </div>

                            {/* Variations */}
                            {selectedMenuItem.variations && selectedMenuItem.variations.length > 0 && (
                                <div style={{ marginBottom: 15 }}>
                                    <label style={labelStyle}>Variation</label>
                                    <RadioGroup
                                        items={selectedMenuItem.variations.filter(v => v.isAvailable)}
                                        valueExpr="id"
                                        displayExpr={(v) => `${v.name} (${v.priceAdjustment >= 0 ? '+' : ''}$${v.priceAdjustment.toFixed(2)})`}
                                        value={selectedVariationId}
                                        onValueChanged={e => setSelectedVariationId(e.value)}
                                    />
                                </div>
                            )}

                            {/* Sides */}
                            {availableSides.length > 0 && (
                                <div style={{ marginBottom: 15 }}>
                                    <label style={labelStyle}>Sides</label>
                                    {availableSides.map(side => (
                                        <div key={side.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                                            <CheckBox
                                                value={!!selectedSides[side.id]}
                                                onValueChanged={e => toggleSide(side.id, e.value)}
                                            />
                                            <span style={{ minWidth: 150 }}>{side.name} (+${side.price.toFixed(2)})</span>
                                            {selectedSides[side.id] && (
                                                <NumberBox
                                                    value={selectedSides[side.id]}
                                                    min={1}
                                                    max={10}
                                                    width={70}
                                                    showSpinButtons
                                                    onValueChanged={e => setSideQuantity(side.id, e.value)}
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Toppings */}
                            {availableToppings.length > 0 && (
                                <div style={{ marginBottom: 15 }}>
                                    <label style={labelStyle}>Toppings</label>
                                    {availableToppings.map(topping => (
                                        <div key={topping.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                                            <CheckBox
                                                value={selectedToppingIds.includes(topping.id)}
                                                onValueChanged={() => toggleTopping(topping.id)}
                                            />
                                            <span>{topping.name} (+${topping.price.toFixed(2)})</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Quantity */}
                            <div style={{ marginBottom: 15 }}>
                                <label style={labelStyle}>Quantity</label>
                                <NumberBox value={itemQuantity} min={1} max={99} showSpinButtons width={100} onValueChanged={e => setItemQuantity(e.value)} />
                            </div>

                            <div style={{ display: 'flex', gap: 10 }}>
                                <Button text="Add to Order" type="success" onClick={confirmAddItem} disabled={selectedMenuItem.variations?.length > 0 && !selectedVariationId} />
                                <Button text="Cancel" stylingMode="outlined" onClick={() => setPopupVisible(false)} />
                            </div>
                        </div>
                    )}
                </div>
            </Popup>
        </div>
    );
}

const labelStyle = { display: 'block', fontWeight: 600, marginBottom: 4, fontSize: 13 };
const sectionStyle = { background: '#fafafa', border: '1px solid #e0e0e0', borderRadius: 6, padding: 16, marginBottom: 16 };
const sectionTitleStyle = { margin: '0 0 12px 0' };
const fieldRow = { display: 'flex', gap: 16 };
const fieldStyle = { flex: 1 };
const lineItemStyle = { background: '#fff', border: '1px solid #ddd', borderRadius: 4, padding: 12, marginTop: 10 };
const subDetailStyle = { fontSize: 12, color: '#666', marginTop: 2 };
const summaryRow = { display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 15 };
const errorStyle = { color: '#d9534f', fontSize: 12, marginTop: 2 };
