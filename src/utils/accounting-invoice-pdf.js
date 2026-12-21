import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { computeLedgerSettlement } from '@/config/operational-accounting-config';

function formatMoney(value) {
  return new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatInvoiceDate(isoDate) {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return String(isoDate);
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  });
}

function loadImageDataUrl(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function sanitizeFileSegment(value, fallback = 'invoice') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

function buildLineItemRows(rec, totalAmount) {
  const items = Array.isArray(rec?.metadata?.lineItems)
    ? rec.metadata.lineItems
    : [];

  if (items.length > 0) {
    const rows = items.map((li) => {
      const qty = Math.max(1, Number(li?.qty || 1));
      const unit = String(li?.unit || 'Units').trim();
      const desc = String(
        li?.description || li?.name || rec?.title || 'Fire Safety Item'
      ).trim();
      const unitPrice = Number(li?.unitPrice ?? li?.price ?? 0);
      const lineTotal =
        li?.lineTotal !== undefined
          ? Number(li.lineTotal)
          : unitPrice > 0
            ? unitPrice * qty
            : 0;
      return [
        String(qty),
        unit,
        desc,
        unitPrice > 0 ? formatMoney(unitPrice) : '—',
        lineTotal > 0 ? formatMoney(lineTotal) : '—',
      ];
    });
    rows.push(['', '', '***Nothing Follows***', '', '']);
    return rows;
  }

  return [
    [
      '1',
      'Lot',
      String(rec?.title || 'Customer Invoice').trim(),
      formatMoney(totalAmount),
      formatMoney(totalAmount),
    ],
    ['', '', '***Nothing Follows***', '', ''],
  ];
}

/**
 * Generates an official 1-page A4 portrait LGCHEM TRADING & MFG. Sales Invoice PDF
 * for Accounts Receivable (AR) records.
 */
export async function exportArSalesInvoicePdf(rec) {
  const leftLogo = await loadImageDataUrl('/images/brand/lgchem-diamond-logo.png');

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const meta = rec?.metadata || {};
  const settlement = computeLedgerSettlement(rec, ['Reconciled', 'Collected']);
  const totalSales = Math.max(0, settlement.total);
  const discount = Math.max(0, Number(meta.discount || 0));
  const netOfVat = Number((totalSales / 1.12).toFixed(2));
  const vatAmount = Number((totalSales - netOfVat).toFixed(2));

  const pageW = 210;
  const margin = 12;
  const contentW = pageW - margin * 2;

  // Header (centered between left logo [12..36] and right SALES INVOICE box [144..198])
  const headerCenterX = 90;
  if (leftLogo) {
    doc.addImage(leftLogo, 'PNG', margin, 11, 24, 15);
  }
  doc.setTextColor(25, 25, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('LGCHEM TRADING & MFG.', headerCenterX, 15.5, { align: 'center' });

  doc.setFontSize(8.5);
  doc.text('A Total Fire Protection & Services Company', headerCenterX, 19.8, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(
    'B7-A L34 PH-1 Lake Mainit St, Springville HTS Gawaran Molino VII',
    headerCenterX,
    23.6,
    { align: 'center' }
  );
  doc.text('4102 Bacoor Cavite Philippines', headerCenterX, 26.8, {
    align: 'center',
  });
  doc.text(
    'Telefax No. (02) 809-2750  |  Tel. Nos. (02) 809-4889  |  (046) 502-7920',
    headerCenterX,
    30.0,
    { align: 'center' }
  );
  doc.text('email add: sales@lgchem.com.ph', headerCenterX, 33.2, {
    align: 'center',
  });
  doc.setFont('helvetica', 'bold');
  doc.text('VAT REG. TIN: 205-590-263-00000', headerCenterX, 36.6, {
    align: 'center',
  });

  // Sales Invoice No. box (top-right)
  doc.setFillColor(35, 35, 35);
  doc.rect(144, 12, 54, 6.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SALES INVOICE', 171, 16.5, { align: 'center' });

  doc.setDrawColor(60, 60, 60);
  doc.setLineWidth(0.35);
  doc.rect(144, 18.5, 54, 10);
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(8.5);
  doc.text('No.', 146.5, 24.8);
  doc.setTextColor(180, 15, 38);
  doc.setFontSize(10);
  doc.text(String(rec?.referenceNo || 'INV-2026-0000'), 195.5, 24.8, {
    align: 'right',
  });

  // 3-Column Info Grid
  const gridY = 41;
  const c1W = 68;
  const c2W = 60;
  const c3W = contentW - c1W - c2W;
  const rowH = 9;

  doc.setDrawColor(80, 80, 80);
  doc.setLineWidth(0.25);
  doc.rect(margin, gridY, contentW, rowH * 4);
  doc.line(margin + c1W, gridY, margin + c1W, gridY + rowH * 4);
  doc.line(margin + c1W + c2W, gridY, margin + c1W + c2W, gridY + rowH * 4);
  for (let i = 1; i < 4; i += 1) {
    doc.line(margin, gridY + rowH * i, margin + contentW, gridY + rowH * i);
  }

  const clientName = String(meta.counterparty || 'Walk-in Client').trim();
  const soldToDisplay = meta.attnPerson
    ? `${clientName} (Attn: ${meta.attnPerson})`
    : clientName;
  const addressDisplay = String(
    meta.clientLocation || meta.deliveryAddress || '—'
  ).trim();
  const poRef = String(meta.orderRef || meta.sourceSalesRef || '—').trim();
  const termsDisplay = String(
    meta.paymentTerms || meta.paymentMethod || '—'
  ).trim();

  const drawCell = (x, y, w, label, value, boldValue = true) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(80, 80, 80);
    doc.text(label, x + 2, y + 3.2);

    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(20, 20, 20);
    const lines = doc.splitTextToSize(String(value || '—'), w - 4);
    doc.text(lines.slice(0, 2), x + 2, y + 6.7);
  };

  // Row 1
  drawCell(margin, gridY, c1W, 'SOLD TO :', soldToDisplay);
  drawCell(margin + c1W, gridY, c2W, 'Prepared by :', 'D. DELA CRUZ');
  drawCell(
    margin + c1W + c2W,
    gridY,
    c3W,
    'Date :',
    formatInvoiceDate(rec?.recordDate)
  );

  // Row 2
  drawCell(margin, gridY + rowH, c1W, 'TIN :', meta.clientTin || '—');
  drawCell(
    margin + c1W,
    gridY + rowH,
    c2W,
    'Certified Correct :',
    'D. DELA CRUZ'
  );
  drawCell(margin + c1W + c2W, gridY + rowH, c3W, 'Customer P.O. No. :', poRef);

  // Row 3
  drawCell(margin, gridY + rowH * 2, c1W, 'ADDRESS :', addressDisplay, false);
  drawCell(
    margin + c1W,
    gridY + rowH * 2,
    c2W,
    'Accounting :',
    'A. DELA CRUZ'
  );
  drawCell(
    margin + c1W + c2W,
    gridY + rowH * 2,
    c3W,
    'Customer P. R. No. :',
    meta.prNo || '—'
  );

  // Row 4
  drawCell(
    margin,
    gridY + rowH * 3,
    c1W,
    'BUSINESS STYLE :',
    meta.businessStyle || '—'
  );
  drawCell(margin + c1W, gridY + rowH * 3, c2W, 'Check by :', 'C. AUSTRIA');
  drawCell(margin + c1W + c2W, gridY + rowH * 3, c3W, 'Terms :', termsDisplay);

  // Articles / Line Items Table
  const itemRows = buildLineItemRows(rec, totalSales);
  const contactNote = [
    meta.clientMobile ? `Mobile: ${meta.clientMobile}` : '',
    meta.clientEmail || meta.customerEmail
      ? `Email: ${meta.clientEmail || meta.customerEmail}`
      : '',
    meta.paymentReference ? `Payment Ref: ${meta.paymentReference}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');

  if (contactNote) {
    itemRows.push(['', '', contactNote, '', '']);
  }

  autoTable(doc, {
    startY: gridY + rowH * 4 + 2,
    margin: { left: margin, right: margin },
    head: [['ITEMS', 'UNIT', 'ARTICLES', 'UNIT PRICE', 'AMOUNT']],
    body: itemRows,
    theme: 'grid',
    headStyles: {
      fillColor: [35, 35, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
      cellPadding: 2.2,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.4,
      lineColor: [90, 90, 90],
      lineWidth: 0.2,
      textColor: [20, 20, 20],
    },
    columnStyles: {
      0: { cellWidth: 18, halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 'auto', halign: 'left' },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
    },
  });

  // Bottom Totals + Terms & Conditions (anchored near bottom of A4 page)
  const afterItemsY = Math.max((doc.lastAutoTable?.finalY || 140) + 6, 178);
  const leftBoxW = 114;
  const rightBoxX = margin + leftBoxW;
  const rightBoxW = contentW - leftBoxW;
  const summaryH = 49;

  doc.setDrawColor(80, 80, 80);
  doc.setLineWidth(0.25);
  doc.rect(margin, afterItemsY, contentW, summaryH);
  doc.line(rightBoxX, afterItemsY, rightBoxX, afterItemsY + summaryH);

  // Left: Terms & Conditions + VAT Breakdown boxes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(25, 25, 25);
  doc.text('Terms and Conditions:', margin + 2, afterItemsY + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(55, 55, 55);
  const termsText =
    'The merchandise covered by this invoice shall remain the property of the vendor until fully paid for by the vendee. No claims will be entertained after receipt of the above mentioned articles. Overdue accounts shall bear 12% interest per annum and an additional sum equal to 25% of the amount due for attorney fees and cost of collection. Parties submit to the jurisdiction of Bacoor, Cavite courts in any legal action.';
  const wrappedTerms = doc.splitTextToSize(termsText, leftBoxW - 4);
  doc.text(wrappedTerms, margin + 2, afterItemsY + 7.5);

  const vatGridY = afterItemsY + 29;
  doc.line(margin, vatGridY, rightBoxX, vatGridY);
  doc.line(margin, vatGridY + 10, rightBoxX, vatGridY + 10);
  doc.line(margin + leftBoxW / 2, vatGridY, margin + leftBoxW / 2, afterItemsY + summaryH);

  drawCell(margin, vatGridY, leftBoxW / 2, 'VATable Sales', formatMoney(netOfVat));
  drawCell(margin + leftBoxW / 2, vatGridY, leftBoxW / 2, 'Zero Rated Sales', '0.00');
  drawCell(margin, vatGridY + 10, leftBoxW / 2, 'VAT-Exempt Sale', '0.00');
  drawCell(margin + leftBoxW / 2, vatGridY + 10, leftBoxW / 2, 'VAT Amount', formatMoney(vatAmount));

  // Right: BIR Totals Stack
  const vatRows = [
    ['Total Sales (VAT Inclusive)', formatMoney(totalSales), false],
    ['Less: VAT', formatMoney(vatAmount), false],
    ['Amount: Net of VAT', formatMoney(netOfVat), false],
    ['Less: SC/PWD Discount', discount > 0 ? formatMoney(discount) : '0.00', false],
    ['Amount Due', formatMoney(Math.max(0, netOfVat - discount)), false],
    ['Add: VAT', formatMoney(vatAmount), false],
    ['TOTAL AMOUNT DUE', `PHP ${formatMoney(totalSales)}`, true],
  ];
  const vRowH = summaryH / vatRows.length;
  vatRows.forEach(([label, val, isTotal], idx) => {
    const ry = afterItemsY + vRowH * idx;
    if (idx > 0) {
      doc.line(rightBoxX, ry, margin + contentW, ry);
    }
    doc.setFont('helvetica', isTotal ? 'bold' : 'normal');
    doc.setFontSize(isTotal ? 8.2 : 7.2);
    doc.setTextColor(isTotal ? 143 : 40, isTotal ? 7 : 40, isTotal ? 31 : 40);
    doc.text(label, rightBoxX + 2, ry + 4.8);
    doc.setFont('helvetica', 'bold');
    doc.text(val, margin + contentW - 2, ry + 4.8, { align: 'right' });
  });

  // Payment Standing strip + Customer Received signature block
  const ackY = afterItemsY + summaryH + 3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(50, 50, 50);
  doc.text(
    `Standing: ${rec?.status || 'Posted'}   |   Paid: PHP ${formatMoney(settlement.paidAmount)}   |   Balance Due: PHP ${formatMoney(settlement.balanceDue)}`,
    margin,
    ackY
  );

  doc.setFontSize(7.6);
  doc.setTextColor(25, 25, 25);
  doc.text(
    'Received the aforesaid items in good order and condition and hereby certify that delivery has been made to my entire satisfaction.',
    margin,
    ackY + 6
  );

  const sigLineY = ackY + 18;
  doc.setDrawColor(90, 90, 90);
  doc.line(margin, sigLineY, margin + 62, sigLineY);
  doc.line(margin + 72, sigLineY, margin + 134, sigLineY);
  doc.line(margin + 144, sigLineY, margin + contentW, sigLineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('PRINT NAME', margin + 31, sigLineY + 4, { align: 'center' });
  doc.text('SIGNATURE', margin + 103, sigLineY + 4, { align: 'center' });
  doc.text('DATE', margin + 165, sigLineY + 4, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(110, 110, 110);
  doc.text(
    'LGCHEM Trading & Manufacturing Management System — Official Sales Invoice Printout',
    margin,
    285
  );

  const refSlug = sanitizeFileSegment(rec?.referenceNo || rec?.id);
  doc.save(`lgchem-sales-invoice-${refSlug}.pdf`);
}
