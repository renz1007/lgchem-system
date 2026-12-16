import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const SERVICE_REASON_PRESETS = {
  'Installation & Setup': [
    'Wall Mounting',
    'FDAS / Alarm Setup',
    'Suppression Commissioning',
    'Signage & Exit Light Setup',
  ],
  'Onboarding & Training': [
    'PASS Extinguisher Demo',
    'Staff Safety Briefing',
    'FDAS Panel Walkthrough',
    'Annual Safety Refresher',
  ],
  'Refilling & Recharging': [
    'Annual Refill',
    'Discharged / Used',
    'Low Pressure Gauge',
    'Hydrostatic Test',
  ],
  'Warranty Claim': [
    'Pressure Drop (Sealed)',
    'Faulty Gauge / Valve',
    'Cylinder Leak',
    'Missing / Defective Part',
  ],
  'Return / Exchange': [
    'Wrong Size / Capacity',
    'Damaged in Transit',
    'Wrong Item Delivered',
    'Defective on Arrival',
  ],
};

export const SERVICE_MODE_OPTIONS = [
  'Pickup & Delivery',
  'On-Site Technician Visit',
  'Alabang Office Drop-off',
  'Bacoor Plant Drop-off',
];

export const TIME_SLOTS = [
  'Morning (8:00 AM – 12:00 PM)',
  'Afternoon (1:00 PM – 5:00 PM)',
];

export const FOLLOW_UP_INQUIRY_TYPES = [
  'Delivery / Dispatch Status',
  'Update Delivery Address / Landmark',
  'BFP / Official Receipt Request',
  'Modify Order (Qty / Items / Schedule)',
];

export const CANCEL_REASON_PRESETS = [
  'Ordered by mistake',
  'Need to change size / quantity',
  'Found another schedule',
  'Duplicate request',
];

export const FOLLOW_UP_CONTACTS = ['Portal Notification', 'SMS / Call', 'Email'];

export function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

export function formatPdfPhp(value) {
  return `PHP ${new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))}`;
}

export function getOrderTone(status) {
  if (status === 'Delivered' || status === 'Completed') return 'success';
  if (status === 'Cancelled') return 'danger';
  if (status === 'Processing' || status === 'Service Requested') {
    return 'warning';
  }
  return 'info';
}

export function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportOrdersCsv(ordersList) {
  const headers = [
    'Order Ref #',
    'Items',
    'Order Date',
    'Warranty Until',
    'Warranty Term',
    'Total (PHP)',
    'Status',
    'After-Sales Ticket',
  ];
  const rows = ordersList.map((order) => {
    const itemsText = (order.items || [])
      .map((i) => `${i.qty}x ${i.name}`)
      .join('; ');
    const serviceRequestType =
      order.serviceRequest?.type ||
      order.serviceRequest?.serviceType ||
      'Service Request';
    const ticketText = order.serviceRequest
      ? `AS-${order.referenceNo} (${serviceRequestType})`
      : order.followUpRequest
        ? `HD-${order.referenceNo} (${order.followUpRequest.type || 'Inquiry'})`
        : 'None';
    return [
      order.referenceNo,
      itemsText,
      order.orderDate || '',
      order.warrantyUntil || '',
      order.warrantyLabel || '',
      Number(order.total || 0).toFixed(2),
      order.status || '',
      ticketText,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lgchem-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportOrdersPdf(ordersList, customer) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFontSize(16);
  doc.setTextColor(143, 7, 31);
  doc.text('LGChem Trading & Manufacturing — Transaction Statement', 14, 16);

  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);
  const customerLabel = customer?.name || customer?.username || 'Customer';
  doc.text(
    `Account: ${customerLabel}  |  Generated: ${new Date().toLocaleString('en-PH')}  |  Orders: ${ordersList.length}  |  Total Value: ${formatPdfPhp(
      ordersList.reduce((sum, o) => sum + Number(o.total || 0), 0)
    )}`,
    14,
    22
  );

  const rows = ordersList.map((order) => {
    const itemsText = (order.items || [])
      .map((i) => `${i.qty}x ${i.name}`)
      .join('\n');
    const warrantyText =
      order.status === 'Processing' || order.status === 'Order Placed'
        ? `Starts on delivery\n(${order.warrantyLabel || 'Pending'})`
        : `${order.warrantyUntil || '—'}\n${order.warrantyLabel || ''}`.trim();
    const serviceRequestType =
      order.serviceRequest?.type ||
      order.serviceRequest?.serviceType ||
      'Service Request';
    const ticketText = order.serviceRequest
      ? `AS-${order.referenceNo}: ${serviceRequestType}`
      : order.followUpRequest
        ? `HD-${order.referenceNo}: ${order.followUpRequest.type || 'Inquiry'}`
        : '—';
    return [
      order.referenceNo,
      itemsText || '—',
      order.orderDate || '—',
      warrantyText,
      formatPdfPhp(order.total),
      order.status || '—',
      ticketText,
    ];
  });

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'Order Ref #',
        'Items',
        'Order Date',
        'Warranty Coverage',
        'Total',
        'Status',
        'After-Sales',
      ],
    ],
    body:
      rows.length > 0
        ? rows
        : [['—', 'No matching transactions found.', '', '', '', '', '']],
    headStyles: { fillColor: [210, 10, 46] },
    styles: { fontSize: 8.5, cellPadding: 2.6, valign: 'top' },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`lgchem-transactions-${stamp}.pdf`);
}

export function exportSingleOrderPdf(order, customer) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFontSize(17);
  doc.setTextColor(143, 7, 31);
  doc.text('LGChem Trading & Manufacturing', 14, 18);

  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);
  doc.text(
    'Alabang Corporate Center, Muntinlupa City  |  (02) 8809-4889  |  sales@lgchem.com.ph',
    14,
    24
  );

  doc.setDrawColor(210, 10, 46);
  doc.setLineWidth(0.6);
  doc.line(14, 28, 196, 28);

  doc.setFontSize(13);
  doc.setTextColor(35, 25, 28);
  doc.text(`Order Receipt — ${order.referenceNo}`, 14, 37);

  doc.setFontSize(10);
  doc.setTextColor(70, 70, 70);
  const customerLabel =
    order.customerName || customer?.name || customer?.username || 'Customer';
  doc.text(`Customer: ${customerLabel}`, 14, 44);
  doc.text(`Order Date: ${order.orderDate || '—'}`, 14, 50);
  doc.text(`Order Status: ${order.status || '—'}`, 120, 44);
  const warrantyLine =
    order.status === 'Processing' || order.status === 'Order Placed'
      ? `Starts on delivery (${order.warrantyLabel || 'Pending'})`
      : `${order.warrantyUntil || '—'} (${order.warrantyLabel || 'Standard'})`;
  doc.text(`Warranty: ${warrantyLine}`, 120, 50);

  const itemRows = (order.items || []).map((item) => {
    const unit = Number(item.price || 0);
    const qty = Number(item.qty || 1);
    return [
      item.name,
      String(qty),
      formatPdfPhp(unit),
      formatPdfPhp(unit * qty),
    ];
  });

  autoTable(doc, {
    startY: 58,
    head: [['Item Description', 'Qty', 'Unit Price', 'Subtotal']],
    body:
      itemRows.length > 0
        ? itemRows
        : [
            [
              'Storefront Order Items',
              '1',
              formatPdfPhp(order.total),
              formatPdfPhp(order.total),
            ],
          ],
    headStyles: { fillColor: [210, 10, 46] },
    styles: { fontSize: 9.5, cellPadding: 3 },
    columnStyles: {
      1: { halign: 'center', cellWidth: 18 },
      2: { halign: 'right', cellWidth: 36 },
      3: { halign: 'right', cellWidth: 36 },
    },
  });

  const finalY = doc.lastAutoTable?.finalY || 95;
  let summaryY = finalY + 9;
  if (order.agreedPrice && Number(order.agreedPrice.discountAmount || 0) > 0) {
    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    const officialTotalVal =
      Number(order.agreedPrice.officialTotal || 0) ||
      Number(order.total || 0) + Number(order.agreedPrice.discountAmount || 0);
    doc.text(
      `Official Subtotal: ${formatPdfPhp(officialTotalVal)}`,
      14,
      summaryY
    );
    summaryY += 5.5;
    const discLabel =
      order.agreedPrice.mode === 'percent' &&
      order.agreedPrice.discountPercent > 0
        ? `Agreed Discount (${order.agreedPrice.discountPercent}%)`
        : 'Agreed Price Discount';
    doc.text(
      `${discLabel}: -${formatPdfPhp(order.agreedPrice.discountAmount)}`,
      14,
      summaryY
    );
    summaryY += 7;
  }

  doc.setFontSize(12);
  doc.setTextColor(143, 7, 31);
  doc.text(`Total Amount: ${formatPdfPhp(order.total)}`, 14, summaryY);

  let noteY = summaryY + 8;
  doc.setFontSize(9.5);
  doc.setTextColor(80, 80, 80);
  if (order.agreedPrice?.note) {
    doc.text(`Pricing Note: ${order.agreedPrice.note}`, 14, noteY, {
      maxWidth: 182,
    });
    noteY += 7;
  }
  if (order.serviceRequest) {
    const serviceRequestType =
      order.serviceRequest.type ||
      order.serviceRequest.serviceType ||
      'Service Request';
    doc.text(
      `After-Sales Ticket (AS-${order.referenceNo}): ${serviceRequestType} — ${order.serviceRequest.notes || 'Submitted'}`,
      14,
      noteY,
      { maxWidth: 182 }
    );
    noteY += 10;
  }
  if (order.followUpRequest) {
    doc.text(
      `Order Inquiry (HD-${order.referenceNo}): ${order.followUpRequest.type} (${order.followUpRequest.contactMethod})`,
      14,
      noteY,
      { maxWidth: 182 }
    );
    noteY += 8;
  }

  doc.setFontSize(8.5);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Generated from LGChem Customer Portal on ${new Date().toLocaleString('en-PH')}`,
    14,
    noteY + 6
  );

  doc.save(`lgchem-receipt-${order.referenceNo}.pdf`);
}
