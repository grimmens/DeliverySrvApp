import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Popup } from 'devextreme-react/popup';
import { Button } from 'devextreme-react/button';

function formatDate(dateStr) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function formatCurrency(val) {
    return '$' + (val ?? 0).toFixed(2);
}

export function generateInvoicePdf(order) {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header - Company Info
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('Delivery Service', 14, 22);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text('123 Main Street, Suite 100', 14, 29);
    doc.text('Phone: (555) 123-4567  |  Email: info@deliveryservice.com', 14, 34);
    doc.setTextColor(0);

    // Line under header
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.5);
    doc.line(14, 38, pageWidth - 14, 38);

    // Invoice details
    let y = 46;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE', 14, y);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    y += 8;
    const details = [
        ['Invoice #:', String(order.id)],
        ['Date:', formatDate(order.createdAt)],
        ['Order Type:', order.orderType || ''],
        ['Status:', order.currentStatus?.name || ''],
    ];
    for (const [label, val] of details) {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 14, y);
        doc.setFont('helvetica', 'normal');
        doc.text(val, 45, y);
        y += 5;
    }

    // Customer section
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Bill To', 14, y);
    y += 6;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    if (order.customerName) { doc.text(order.customerName, 14, y); y += 5; }
    if (order.customerPhone) { doc.text('Phone: ' + order.customerPhone, 14, y); y += 5; }
    if (order.customerAddress) { doc.text('Address: ' + order.customerAddress, 14, y); y += 5; }

    // Line items table
    y += 6;
    const items = (order.lineItems || []).map((li) => {
        const sides = (li.sides || []).map((s) => s.side?.name || s.sideId).join(', ');
        const toppings = (li.toppings || []).map((t) => t.topping?.name || t.toppingId).join(', ');
        const discounts = (li.discounts || []).reduce((sum, d) => sum + (d.discountValue || 0), 0);
        return [
            li.menuItem?.name || li.menuItemId || '',
            li.variation?.name || '',
            String(li.quantity),
            formatCurrency(li.unitPrice),
            sides || '-',
            toppings || '-',
            discounts > 0 ? formatCurrency(discounts) : '-',
            formatCurrency(li.lineTotal),
        ];
    });

    autoTable(doc, {
        startY: y,
        head: [['Item', 'Variation', 'Qty', 'Unit Price', 'Sides', 'Toppings', 'Discounts', 'Total']],
        body: items,
        theme: 'grid',
        headStyles: {
            fillColor: [30, 41, 59],
            textColor: 255,
            fontStyle: 'bold',
            fontSize: 8,
        },
        bodyStyles: { fontSize: 8 },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        margin: { left: 14, right: 14 },
        columnStyles: {
            2: { halign: 'center' },
            3: { halign: 'right' },
            6: { halign: 'right' },
            7: { halign: 'right' },
        },
    });

    // Totals section
    y = doc.lastAutoTable.finalY + 10;
    const totalsX = pageWidth - 14 - 70;
    const totals = [
        ['SubTotal:', formatCurrency(order.subTotal)],
        ['Discount:', formatCurrency(order.discountTotal)],
        ['Tax:', formatCurrency(order.taxAmount)],
        ['Delivery Fee:', formatCurrency(order.deliveryFee)],
    ];

    doc.setFontSize(9);
    for (const [label, val] of totals) {
        doc.setFont('helvetica', 'normal');
        doc.text(label, totalsX, y);
        doc.text(val, pageWidth - 14, y, { align: 'right' });
        y += 5;
    }

    // Total (bold)
    y += 2;
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.3);
    doc.line(totalsX, y - 3, pageWidth - 14, y - 3);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Total:', totalsX, y);
    doc.text(formatCurrency(order.totalAmount), pageWidth - 14, y, { align: 'right' });

    // Footer
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100);
    doc.text('Thank you for your order!', pageWidth / 2, pageHeight - 20, { align: 'center' });

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Page 1`, pageWidth / 2, pageHeight - 12, { align: 'center' });

    doc.save(`invoice-${order.id}.pdf`);
    return doc;
}

export function InvoicePreview({ order, onClose }) {
    const [blobUrl, setBlobUrl] = useState(null);

    useEffect(() => {
        if (!order) return;
        const doc = new jsPDF('p', 'mm', 'a4');
        // Duplicate the PDF generation for preview (output as blob URL)
        generatePdfContent(doc, order);
        const blob = doc.output('blob');
        const url = URL.createObjectURL(blob);
        setBlobUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [order]);

    return (
        <Popup
            visible={!!order}
            onHiding={onClose}
            title={`Invoice Preview - Order #${order?.id || ''}`}
            width={800}
            height={600}
            showCloseButton={true}
        >
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ flex: 1, minHeight: 0 }}>
                    {blobUrl ? (
                        <iframe
                            src={blobUrl}
                            style={{ width: '100%', height: '100%', border: 'none' }}
                            title="Invoice Preview"
                        />
                    ) : (
                        <p style={{ textAlign: 'center', color: '#888', paddingTop: 40 }}>Generating preview...</p>
                    )}
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', padding: '12px 0 0' }}>
                    <Button
                        text="Download"
                        type="success"
                        stylingMode="contained"
                        icon="download"
                        onClick={() => order && generateInvoicePdf(order)}
                    />
                    <Button text="Close" stylingMode="outlined" onClick={onClose} />
                </div>
            </div>
        </Popup>
    );
}

// Shared PDF content generation (used by both preview and download)
function generatePdfContent(doc, order) {
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('Delivery Service', 14, 22);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text('123 Main Street, Suite 100', 14, 29);
    doc.text('Phone: (555) 123-4567  |  Email: info@deliveryservice.com', 14, 34);
    doc.setTextColor(0);

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.5);
    doc.line(14, 38, pageWidth - 14, 38);

    let y = 46;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE', 14, y);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    y += 8;
    const details = [
        ['Invoice #:', String(order.id)],
        ['Date:', formatDate(order.createdAt)],
        ['Order Type:', order.orderType || ''],
        ['Status:', order.currentStatus?.name || ''],
    ];
    for (const [label, val] of details) {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 14, y);
        doc.setFont('helvetica', 'normal');
        doc.text(val, 45, y);
        y += 5;
    }

    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Bill To', 14, y);
    y += 6;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    if (order.customerName) { doc.text(order.customerName, 14, y); y += 5; }
    if (order.customerPhone) { doc.text('Phone: ' + order.customerPhone, 14, y); y += 5; }
    if (order.customerAddress) { doc.text('Address: ' + order.customerAddress, 14, y); y += 5; }

    y += 6;
    const items = (order.lineItems || []).map((li) => {
        const sides = (li.sides || []).map((s) => s.side?.name || s.sideId).join(', ');
        const toppings = (li.toppings || []).map((t) => t.topping?.name || t.toppingId).join(', ');
        const discounts = (li.discounts || []).reduce((sum, d) => sum + (d.discountValue || 0), 0);
        return [
            li.menuItem?.name || li.menuItemId || '',
            li.variation?.name || '',
            String(li.quantity),
            formatCurrency(li.unitPrice),
            sides || '-',
            toppings || '-',
            discounts > 0 ? formatCurrency(discounts) : '-',
            formatCurrency(li.lineTotal),
        ];
    });

    autoTable(doc, {
        startY: y,
        head: [['Item', 'Variation', 'Qty', 'Unit Price', 'Sides', 'Toppings', 'Discounts', 'Total']],
        body: items,
        theme: 'grid',
        headStyles: {
            fillColor: [30, 41, 59],
            textColor: 255,
            fontStyle: 'bold',
            fontSize: 8,
        },
        bodyStyles: { fontSize: 8 },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        margin: { left: 14, right: 14 },
        columnStyles: {
            2: { halign: 'center' },
            3: { halign: 'right' },
            6: { halign: 'right' },
            7: { halign: 'right' },
        },
    });

    y = doc.lastAutoTable.finalY + 10;
    const totalsX = pageWidth - 14 - 70;
    const totals = [
        ['SubTotal:', formatCurrency(order.subTotal)],
        ['Discount:', formatCurrency(order.discountTotal)],
        ['Tax:', formatCurrency(order.taxAmount)],
        ['Delivery Fee:', formatCurrency(order.deliveryFee)],
    ];

    doc.setFontSize(9);
    for (const [label, val] of totals) {
        doc.setFont('helvetica', 'normal');
        doc.text(label, totalsX, y);
        doc.text(val, pageWidth - 14, y, { align: 'right' });
        y += 5;
    }

    y += 2;
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.3);
    doc.line(totalsX, y - 3, pageWidth - 14, y - 3);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Total:', totalsX, y);
    doc.text(formatCurrency(order.totalAmount), pageWidth - 14, y, { align: 'right' });

    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100);
    doc.text('Thank you for your order!', pageWidth / 2, pageHeight - 20, { align: 'center' });

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('Page 1', pageWidth / 2, pageHeight - 12, { align: 'center' });
}
