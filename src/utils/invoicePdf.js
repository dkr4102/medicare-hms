import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const THEME = {
    primary: [15, 76, 129],      // Deep clinical navy-teal
    accent: [13, 148, 136],      // Medical teal
    slate900: [15, 23, 42],
    slate700: [51, 65, 85],
    slate500: [100, 116, 139],
    slate200: [226, 232, 240],
    slate50: [248, 250, 252],
    emeraldBg: [236, 253, 245],
    emeraldText: [5, 150, 105],
    amberBg: [255, 251, 235],
    amberText: [217, 119, 6],
    danger: [220, 38, 38],
    white: [255, 255, 255],
};

const toNumber = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const formatCurrency = (value) => `Rs. ${toNumber(value).toFixed(2)}`;

const formatInvoiceDate = (bill) => {
    if (bill?.billingDate && typeof bill.billingDate === 'string' && bill.billingDate.trim()) {
        return bill.billingDate.trim();
    }
    const created = bill?.createdAt;
    if (created) {
        if (typeof created === 'string') {
            const parsed = new Date(created);
            if (!Number.isNaN(parsed.getTime())) {
                return parsed.toLocaleDateString();
            }
        } else if (typeof created.toDate === 'function') {
            return created.toDate().toLocaleDateString();
        } else if (typeof created.toMillis === 'function') {
            return new Date(created.toMillis()).toLocaleDateString();
        }
    }
    return new Date().toLocaleDateString();
};

const computeTotals = (bill) => {
    const items = Array.isArray(bill?.items) ? bill.items : [];
    const computed = items.reduce(
        (acc, item) => {
            const price = toNumber(item?.price);
            const qty = toNumber(item?.qty);
            const discPct = toNumber(item?.discount);
            const gstPct = toNumber(item?.gst);

            const gross = price * qty;
            const disc = gross * (discPct / 100);
            const taxable = gross - disc;
            const gst = taxable * (gstPct / 100);

            acc.subTotal += gross;
            acc.totalDiscount += disc;
            acc.totalGST += gst;
            acc.grandTotal += taxable + gst;
            return acc;
        },
        { subTotal: 0, totalDiscount: 0, totalGST: 0, grandTotal: 0 }
    );

    const subTotal = bill?.subTotal != null ? toNumber(bill.subTotal) : computed.subTotal;
    const totalDiscount = bill?.totalDiscount != null ? toNumber(bill.totalDiscount) : computed.totalDiscount;
    const totalGST = bill?.totalGST != null ? toNumber(bill.totalGST) : computed.totalGST;
    const totalAmount =
        bill?.totalAmount != null
            ? toNumber(bill.totalAmount)
            : bill?.amount != null
                ? toNumber(bill.amount)
                : computed.grandTotal;

    return { subTotal, totalDiscount, totalGST, totalAmount };
};

const drawMedicalEmblem = (doc, x, y, size) => {
    doc.setFillColor(...THEME.primary);
    doc.roundedRect(x, y, size, size, 2, 2, 'F');

    doc.setFillColor(...THEME.white);
    const barThick = size * 0.24;
    const barLen = size * 0.6;
    const cx = x + size / 2;
    const cy = y + size / 2;

    doc.rect(cx - barThick / 2, cy - barLen / 2, barThick, barLen, 'F');
    doc.rect(cx - barLen / 2, cy - barThick / 2, barLen, barThick, 'F');
};

const fitText = (doc, text, maxWidth) => {
    const str = String(text ?? '');
    if (doc.getTextWidth(str) <= maxWidth) return str;
    let trimmed = str;
    while (trimmed.length > 3 && doc.getTextWidth(`${trimmed}...`) > maxWidth) {
        trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed}...`;
};

/**
 * Generates and downloads a hospital-grade pharmacy tax invoice PDF with clean
 * card alignment and guaranteed non-overlapping financial summary layout.
 */
export function generatePharmacyInvoicePdf(bill = {}, options = {}) {
    const { save = true, copyLabel = 'Official Pharmacy Receipt' } = options;

    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    const contentWidth = pageWidth - margin * 2; // 182mm
    const rightX = pageWidth - margin;           // 196mm

    const totals = computeTotals(bill);
    const rawId = bill?.id ? String(bill.id) : 'TEMP';
    const shortId = rawId.slice(0, 8).toUpperCase();
    const issueDate = formatInvoiceDate(bill);
    const paymentMode = String(bill?.paymentMode || 'Cash').toUpperCase();
    const statusText = String(bill?.status || 'Paid').toUpperCase();
    const isPaid = statusText === 'PAID' || statusText === 'COMPLETED';

    // 1. Top Clinical Accent Bar & Light Header Band
    doc.setFillColor(...THEME.primary);
    doc.rect(0, 0, pageWidth, 3.5, 'F');

    doc.setFillColor(...THEME.slate50);
    doc.rect(0, 3.5, pageWidth, 30.5, 'F');
    doc.setDrawColor(...THEME.slate200);
    doc.setLineWidth(0.3);
    doc.line(0, 34, pageWidth, 34);

    drawMedicalEmblem(doc, margin, 11.5, 11);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...THEME.slate900);
    doc.text('HEALTHCARE HMS', margin + 15, 17.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate500);
    doc.text('Multi-Specialty Hospital & Pharmacy Dispensary', margin + 15, 22.8);

    doc.setFontSize(8);
    doc.setTextColor(...THEME.slate700);
    doc.text('Sector 45, Medical Hub, Tech City, India', rightX, 14.5, { align: 'right' });
    doc.text('24/7 Pharmacy Support: +91 98765 43210', rightX, 19.3, { align: 'right' });
    doc.text('Email: info@healthcarehms.com', rightX, 24.1, { align: 'right' });

    // 2. Invoice Title Row & Payment Status Pill
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...THEME.primary);
    doc.text('TAX INVOICE', margin, 44.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...THEME.slate500);
    doc.text(copyLabel, margin, 49.3);

    const pillW = 24;
    const pillH = 6.5;
    const pillX = rightX - pillW;
    const pillY = 39.5;
    doc.setFillColor(...(isPaid ? THEME.emeraldBg : THEME.amberBg));
    doc.setDrawColor(...(isPaid ? THEME.emeraldText : THEME.amberText));
    doc.setLineWidth(0.3);
    doc.roundedRect(pillX, pillY, pillW, pillH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...(isPaid ? THEME.emeraldText : THEME.amberText));
    doc.text(statusText, pillX + pillW / 2, pillY + 4.4, { align: 'center' });

    // 3. Side-by-Side Rounded Cards (Patient Details & Invoice Details)
    const cardY = 54;
    const cardH = 30;
    const gap = 4;
    const leftCardW = 96;
    const rightCardX = margin + leftCardW + gap;
    const rightCardW = contentWidth - leftCardW - gap; // 82mm

    // Left Card: Patient & Clinical Details
    doc.setFillColor(...THEME.white);
    doc.setDrawColor(...THEME.slate200);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, cardY, leftCardW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...THEME.primary);
    doc.text('PATIENT & CLINICAL DETAILS', margin + 4, cardY + 5.8);
    doc.line(margin + 4, cardY + 8, margin + leftCardW - 4, cardY + 8);

    const patientRows = [
        ['Patient', bill?.patientName || 'Walk-in Patient'],
        ['Mobile', bill?.patientMobile || 'N/A'],
        ['Doctor', bill?.doctorName || 'N/A'],
    ];

    patientRows.forEach(([label, val], idx) => {
        const rowY = cardY + 13.5 + idx * 5.8;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...THEME.slate500);
        doc.text(`${label}:`, margin + 4, rowY);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...THEME.slate900);
        doc.text(fitText(doc, val, leftCardW - 28), margin + 22, rowY);
    });

    // Right Card: Invoice Metadata
    doc.setFillColor(...THEME.slate50);
    doc.setDrawColor(...THEME.slate200);
    doc.roundedRect(rightCardX, cardY, rightCardW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...THEME.primary);
    doc.text('INVOICE DETAILS', rightCardX + 4, cardY + 5.8);
    doc.line(rightCardX + 4, cardY + 8, rightCardX + rightCardW - 4, cardY + 8);

    const rxSuffix = bill?.prescriptionId ? `  |  Rx: ${bill.prescriptionId}` : '';
    const invoiceRows = [
        ['Invoice No.', `#RX-${shortId}`],
        ['Issue Date', issueDate],
        ['Payment', `${paymentMode}${rxSuffix}`],
    ];

    invoiceRows.forEach(([label, val], idx) => {
        const rowY = cardY + 13.5 + idx * 5.8;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...THEME.slate500);
        doc.text(`${label}:`, rightCardX + 4, rowY);

        doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
        doc.setTextColor(...THEME.slate900);
        doc.text(fitText(doc, val, rightCardW - 30), rightCardX + rightCardW - 4, rowY, { align: 'right' });
    });

    // 4. Itemized Medicine Table (exact 182mm total width)
    const items = Array.isArray(bill?.items) ? bill.items : [];
    const tableData = items.length > 0
        ? items.map((item, idx) => {
            const price = toNumber(item?.price);
            const qty = toNumber(item?.qty);
            const disc = toNumber(item?.discount);
            const gst = toNumber(item?.gst);
            const lineTotal = price * qty * (1 - disc / 100) * (1 + gst / 100);

            return [
                String(idx + 1),
                item?.name || 'Medication Item',
                formatCurrency(price),
                String(qty),
                `${disc}%`,
                `${gst}%`,
                formatCurrency(lineTotal),
            ];
        })
        : [['-', 'Pharmacy Billing Entry', '-', '-', '-', '-', formatCurrency(totals.totalAmount)]];

    autoTable(doc, {
        startY: 90,
        margin: { left: margin, right: margin },
        head: [['#', 'Medicine Description', 'Unit Price', 'Qty', 'Disc %', 'GST %', 'Amount']],
        body: tableData,
        theme: 'grid',
        headStyles: {
            fillColor: THEME.primary,
            textColor: THEME.white,
            fontSize: 8.5,
            fontStyle: 'bold',
            cellPadding: { top: 3.5, bottom: 3.5, left: 2.5, right: 2.5 },
            lineColor: THEME.primary,
            lineWidth: 0.2,
        },
        bodyStyles: {
            fontSize: 8.5,
            textColor: THEME.slate900,
            cellPadding: { top: 3.2, bottom: 3.2, left: 2.5, right: 2.5 },
            lineColor: THEME.slate200,
            lineWidth: 0.2,
        },
        alternateRowStyles: {
            fillColor: THEME.slate50,
        },
        columnStyles: {
            0: { cellWidth: 10, halign: 'center' },
            1: { cellWidth: 66, halign: 'left' },
            2: { cellWidth: 26, halign: 'right' },
            3: { cellWidth: 14, halign: 'center' },
            4: { cellWidth: 18, halign: 'right' },
            5: { cellWidth: 18, halign: 'right' },
            6: { cellWidth: 30, halign: 'right', fontStyle: 'bold' },
        },
        didParseCell: (hookData) => {
            if (hookData.section === 'head') {
                if (hookData.column.index === 0 || hookData.column.index === 3) {
                    hookData.cell.styles.halign = 'center';
                } else if ([2, 4, 5, 6].includes(hookData.column.index)) {
                    hookData.cell.styles.halign = 'right';
                }
            }
        },
    });

    let blockY = (doc.lastAutoTable?.finalY || 115) + 10;
    const neededBlockHeight = 62;
    if (blockY + neededBlockHeight > pageHeight - 16) {
        doc.addPage();
        blockY = 20;
    }

    // 5. Left Column: Terms & Pharmacist Verification
    const termsX = margin;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.primary);
    doc.text('TERMS & DISPENSARY NOTES', termsX, blockY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...THEME.slate500);
    doc.text('1. Medicines once sold will not be taken back or exchanged.', termsX, blockY + 11.5);
    doc.text('2. Please verify batch numbers and expiry dates at pickup.', termsX, blockY + 16.5);
    doc.text('3. Keep this tax invoice for insurance claims and records.', termsX, blockY + 21.5);

    doc.setDrawColor(...THEME.slate200);
    doc.setLineWidth(0.3);
    doc.line(termsX, blockY + 38, termsX + 52, blockY + 38);
    doc.setFontSize(7.5);
    doc.text('Authorized Pharmacist', termsX, blockY + 42.5);

    // 6. Right Column: Wide Summary Card (88mm wide -> zero text overlap)
    const sumW = 88;
    const sumX = rightX - sumW; // 108mm..196mm
    const sumH = 44;
    const labelX = sumX + 5;    // 113mm
    const valueX = rightX - 5;  // 191mm (78mm inner span)

    doc.setFillColor(...THEME.slate50);
    doc.setDrawColor(...THEME.slate200);
    doc.setLineWidth(0.35);
    doc.roundedRect(sumX, blockY, sumW, sumH, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...THEME.slate700);
    doc.text('Sub Total', labelX, blockY + 8);
    doc.text(formatCurrency(totals.subTotal), valueX, blockY + 8, { align: 'right' });

    doc.text('Discount', labelX, blockY + 14.8);
    doc.setTextColor(...(totals.totalDiscount > 0 ? THEME.danger : THEME.slate700));
    doc.text(`- ${formatCurrency(totals.totalDiscount)}`, valueX, blockY + 14.8, { align: 'right' });

    doc.setTextColor(...THEME.slate700);
    doc.text('Tax (GST)', labelX, blockY + 21.6);
    doc.text(`+ ${formatCurrency(totals.totalGST)}`, valueX, blockY + 21.6, { align: 'right' });

    // Solid Grand Total Footer Band inside Summary Card
    const grandBandY = blockY + 29;
    const grandBandH = 15;
    doc.setFillColor(...THEME.primary);
    doc.roundedRect(sumX, grandBandY, sumW, grandBandH, 2, 2, 'F');
    // Square off top corners of the band so it sits flush with the card walls
    doc.rect(sumX, grandBandY, sumW, 3, 'F');

    const grandBaselineY = grandBandY + 9.6;
    const grandLabel = 'GRAND TOTAL';
    const grandValueText = formatCurrency(totals.totalAmount);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...THEME.white);
    doc.setFontSize(10.5);
    doc.text(grandLabel, labelX, grandBaselineY);
    const grandLabelWidth = doc.getTextWidth(grandLabel);

    doc.setFontSize(12);
    doc.text(grandValueText, valueX, grandBaselineY, { align: 'right' });
    const grandValueWidth = doc.getTextWidth(grandValueText);

    // 7. Page Bottom Footer
    doc.setDrawColor(...THEME.slate200);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 17, rightX, pageHeight - 17);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...THEME.slate500);
    doc.text('Get well soon! Thank you for choosing Healthcare HMS.', margin, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.text(`Invoice #RX-${shortId}`, rightX, pageHeight - 11, { align: 'right' });

    if (save) {
        const safePatient = (bill?.patientName || 'Patient')
            .trim()
            .replace(/[^a-zA-Z0-9_-]+/g, '_') || 'Patient';
        doc.save(`Invoice_${safePatient}_RX-${shortId}.pdf`);
    }

    return {
        doc,
        metrics: {
            grandLabelEndX: labelX + grandLabelWidth,
            grandValueStartX: valueX - grandValueWidth,
            gapMm: (valueX - grandValueWidth) - (labelX + grandLabelWidth),
        },
    };
}
