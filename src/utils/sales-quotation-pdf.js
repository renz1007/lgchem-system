import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

function formatCurrencyNumber(value) {
  return Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatLongDate(dateStr) {
  const parsed = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(parsed.getTime())) return String(dateStr || '');
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatStampDate(dateStr) {
  const d = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${mm}-${dd}-${now.getFullYear()}`;
  }
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${mm}-${dd}-${d.getFullYear()}`;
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

function formatWarrantyYears(years) {
  if (years === 5) return '5 (five) years';
  if (years === 2) return '2 (two) years';
  return '1 (one) year';
}

function getLineItemLabel(item) {
  return (
    item?.name ||
    item?.description ||
    item?.productName ||
    item?.title ||
    'Item'
  );
}

function deriveDynamicSpecs(rec, items) {
  const haystack = [
    rec.title,
    rec.category,
    ...items.map((item) => getLineItemLabel(item)),
  ]
    .join(' ')
    .toLowerCase();

  const itemSignals = items.map((item) =>
    `${item.id || ''} ${getLineItemLabel(item)}`.toLowerCase()
  );
  const hasBrandNew =
    itemSignals.some(
      (s) =>
        s.startsWith('new-') ||
        s.includes('brand new') ||
        s.includes('new unit')
    ) ||
    haystack.includes('brand new') ||
    haystack.includes('new unit');
  const hasRefill =
    itemSignals.some(
      (s) => s.startsWith('ref-') || s.includes('refill')
    ) ||
    haystack.includes('refill') ||
    !hasBrandNew;

  const isBrandNewOnly = hasBrandNew && !hasRefill;
  const isMixed = hasBrandNew && hasRefill;

  const contents = [];
  const warrantyEntries = [];

  if (haystack.includes('dry') || haystack.includes('mono ammonium')) {
    contents.push('Mono Ammonium Phosphate');
    warrantyEntries.push({
      label: 'Dry Chemical (ABC)',
      years: hasBrandNew && !hasRefill ? 2 : 1,
    });
  }
  if (haystack.includes('afff') || haystack.includes('foam')) {
    contents.push('Aqueous Film Forming Foam');
    warrantyEntries.push({
      label: 'AFFF (Foam)',
      years: hasBrandNew && !hasRefill ? 2 : 1,
    });
  }
  if (haystack.includes('hcfc')) {
    contents.push('Dichloro Trifluoroethane (HCFC-123)');
    warrantyEntries.push({
      label: 'HCFC',
      years: hasBrandNew && !hasRefill ? 5 : 2,
    });
  }
  if (
    haystack.includes('hcf 236') ||
    haystack.includes('hcf236') ||
    haystack.includes('hfc') ||
    haystack.includes('fm-200') ||
    haystack.includes('fm200') ||
    haystack.includes('clean agent') ||
    haystack.includes('hexafluoropropane')
  ) {
    contents.push('Hexafluoropropane (HFC-236fa)');
    warrantyEntries.push({
      label: 'HFC / Clean Agent',
      years: hasBrandNew && !hasRefill ? 5 : 2,
    });
  }
  if (haystack.includes('co2') || haystack.includes('carbon dioxide')) {
    contents.push('Carbon Dioxide');
    warrantyEntries.push({
      label: 'CO2',
      years: 1,
    });
  }

  const contentText =
    contents.length > 0
      ? contents.join(' / ')
      : 'Fire Protection Equipment & Agent';

  const serviceLabel = isMixed
    ? 'Brand New & Refill'
    : isBrandNewOnly
      ? 'Brand New'
      : 'Refill';

  let warrantyText = '';
  if (warrantyEntries.length === 0) {
    warrantyText = `1 (one) year against inherent defects - ${serviceLabel}`;
  } else {
    const uniqueYears = [...new Set(warrantyEntries.map((e) => e.years))];
    if (uniqueYears.length === 1) {
      const typeNames = warrantyEntries.map((e) => e.label).join(' / ');
      warrantyText = `${formatWarrantyYears(uniqueYears[0])} against inherent defects - ${serviceLabel} (${typeNames})`;
    } else {
      const perType = warrantyEntries
        .map((e) => `${e.label}: ${formatWarrantyYears(e.years)}`)
        .join('; ');
      warrantyText = `${perType} against inherent defects - ${serviceLabel}`;
    }
  }

  const tableHeading = isMixed
    ? 'A.) Brand New & Refilling Charge Fire Extinguishers'
    : isBrandNewOnly
      ? 'A.) Brand New Charge Fire Extinguishers'
      : 'A.) Refilling Charge Fire Extinguishers';

  const isRefill = hasRefill;

  return { contentText, warrantyText, tableHeading, isRefill };
}

/**
 * Generates an official LGChem Trading & Mfg. Quotation PDF matching
 * the company template with dynamic recipient, quote #, date, items,
 * content, warranty, closing note, and signatory block.
 */
export async function exportOfficialQuotationPdf(
  rec,
  preparedByName = '',
  options = {}
) {
  const { withStamp = false } = options;
  const [leftLogo, rightLogo] = await Promise.all([
    loadImageDataUrl('/images/brand/lgchem-diamond-logo.png'),
    loadImageDataUrl('/images/brand/bps-certified-logo.png'),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const meta = rec.metadata || {};
  const items = Array.isArray(meta.lineItems) ? meta.lineItems : [];
  const { contentText, warrantyText, tableHeading, isRefill } =
    deriveDynamicSpecs(rec, items);

  // Header Logos & Company Title
  if (leftLogo) {
    doc.addImage(leftLogo, 'PNG', margin, 10, 26, 15);
  }
  if (rightLogo) {
    doc.addImage(rightLogo, 'PNG', pageWidth - margin - 18, 9, 17, 17);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(45, 45, 45);
  doc.text('LGCHEM TRADING & MFG.', pageWidth / 2, 17, { align: 'center' });

  doc.setDrawColor(143, 7, 31);
  doc.setLineWidth(0.6);
  doc.line(margin + 28, 19.5, pageWidth - margin - 20, 19.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 20, 35);
  doc.text('A TOTAL FIRE PROTECTION & SERVICES COMPANY', pageWidth / 2, 24, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(50, 50, 50);
  doc.text('Website: www.lgchem.com.ph', pageWidth / 2, 28, {
    align: 'center',
  });
  doc.text('E-mail: lgchemt.com.ph', pageWidth / 2, 31.5, {
    align: 'center',
  });

  // TO / Location / Mobile No. / Email Add / ATTENTION Block
  let y = 41;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(25, 25, 25);
  doc.text(
    `TO: ${(meta.accountName || rec.title || '—').toUpperCase()}`,
    margin,
    y
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  if (meta.clientLocation) {
    y += 5;
    doc.text(`Location: ${meta.clientLocation}`, margin + 10, y);
  }
  if (meta.clientMobile) {
    y += 4.3;
    doc.text(`Mobile No.: ${meta.clientMobile}`, margin + 10, y);
  }
  if (meta.clientEmail) {
    y += 4.3;
    doc.text(`Email Add: ${meta.clientEmail}`, margin + 10, y);
  }

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    `ATTENTION: ${meta.attnPerson || meta.accountName || "Sir / Ma'am"}`,
    margin,
    y
  );

  // QUOTATION Title & NO. / Date
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('QUOTATION', pageWidth / 2, y, { align: 'center' });

  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('NO.:', pageWidth - margin - 54, y);
  doc.setFont('helvetica', 'bold');
  doc.text(rec.referenceNo || '—', pageWidth - margin - 38, y);
  doc.setFont('helvetica', 'normal');
  doc.text(formatLongDate(rec.recordDate), pageWidth - margin - 38, y + 4.3);

  // Salutation & Intro
  y += 8.5;
  doc.setFontSize(9.5);
  doc.text("Dear Ma'am/Sir,", margin, y);
  y += 5.5;
  doc.text(
    '        We are pleased to submit our price quotation for your fire extinguisher requirement as follows:',
    margin,
    y,
    { maxWidth: pageWidth - margin * 2 }
  );

  // Specs Block
  y += 8.5;
  const specRows = [
    ['BRAND', 'FIRE PRO'],
    ['CONTENT', contentText],
    ['WARRANTY', warrantyText],
    ['PURITY', '85%-100% as per PIPAC results'],
    ['APPROVAL', 'ISO Aligned and BPS Approved'],
  ];

  specRows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`: ${val}`, margin + 26, y);
    y += 4.4;
  });

  // Main Items Table
  y += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(tableHeading, margin, y);

  const tableBody =
    items.length > 0
      ? items.map((li) => {
          const unitPrice = Number(li.unitPrice ?? li.price ?? 0);
          const lineTotal = Number(
            li.lineTotal ?? Number(li.qty || 1) * unitPrice
          );
          return [
            `${li.qty} Unit`,
            getLineItemLabel(li),
            formatCurrencyNumber(unitPrice),
            formatCurrencyNumber(lineTotal),
          ];
        })
      : [
          [
            '1 Unit',
            rec.title,
            formatCurrencyNumber(rec.amount),
            formatCurrencyNumber(rec.amount),
          ],
        ];

  const disc = Number(meta.discount || 0);
  if (disc > 0) {
    tableBody.push([
      '',
      'Less: Upfront Discount',
      '',
      `-${formatCurrencyNumber(disc)}`,
    ]);
  }

  autoTable(doc, {
    startY: y + 2,
    margin: { left: margin, right: margin },
    head: [['QUANTITY', 'DESCRIPTION', 'UNIT PRICE', 'TOTAL AMOUNT']],
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.2,
      lineColor: [90, 90, 90],
      lineWidth: 0.25,
      textColor: [25, 25, 25],
    },
    headStyles: {
      fillColor: [242, 242, 242],
      textColor: [25, 25, 25],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 24 },
      2: { halign: 'right', cellWidth: 28 },
      3: { halign: 'right', cellWidth: 32 },
    },
  });

  let afterTableY = (doc.lastAutoTable?.finalY || y + 25) + 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(163, 8, 36);
  doc.text(
    `TOTAL AMOUNT:  ${formatCurrencyNumber(rec.amount)}`,
    pageWidth - margin,
    afterTableY,
    { align: 'right' }
  );
  doc.setTextColor(25, 25, 25);

  // Defective Parts Note Table (shown for Refilling quotes)
  let nextY = afterTableY + 6;
  if (isRefill) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.text(
      '*Note: Additional charge for defective parts of Fire Extinguisher',
      margin,
      nextY
    );

    autoTable(doc, {
      startY: nextY + 1.5,
      margin: { left: margin, right: margin + 78 },
      body: [
        ['Fire Extinguisher hose', '5.0 lbs.', 'Php. 165.00'],
        ['', '10.0 lbs', 'Php. 195.00'],
        ['Pressure gauge', '195 psi', 'Php. 165.00'],
        ['Hose belt', '10.0 lbs.', 'Php. 45.00'],
      ],
      theme: 'grid',
      styles: {
        fontSize: 7.8,
        cellPadding: 1.4,
        lineColor: [110, 110, 110],
        lineWidth: 0.2,
        textColor: [30, 30, 30],
      },
      columnStyles: {
        1: { halign: 'center', cellWidth: 20 },
        2: { halign: 'right', cellWidth: 24 },
      },
    });
    nextY = (doc.lastAutoTable?.finalY || nextY + 20) + 6;
  }

  // Delivery & Terms
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'Note: Free Delivery within Metro Manila, and selected nearby municipalities.',
    margin,
    nextY
  );

  let stampBottomY = 0;
  if (withStamp) {
    const drawStampBox = (x, yPos, w, h, label, dateText) => {
      doc.setDrawColor(29, 78, 216);
      doc.setTextColor(29, 78, 216);
      doc.setLineWidth(0.7);
      doc.rect(x, yPos, w, h);
      doc.setLineWidth(0.25);
      doc.rect(x + 1.2, yPos + 1.2, w - 2.4, h - 2.4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(label, x + w / 2, yPos + 8.5, {
        align: 'center',
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(`Date: ${dateText}`, x + w / 2, yPos + 14.5, {
        align: 'center',
      });
    };

    const stampX = pageWidth - margin - 58;
    const stampY = afterTableY + 10;
    const stampW = 58;
    const stampH = 18;
    const emailedDate = formatStampDate(meta.servedAt || rec.recordDate);

    drawStampBox(stampX, stampY, stampW, stampH, 'EMAILED', emailedDate);
    stampBottomY = stampY + stampH;

    const thruName = meta.attnPerson || rec.metadata?.accountName || '';
    if (thruName) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.text(`Thru: ${thruName}`, stampX + 1, stampBottomY + 4.8, {
        maxWidth: stampW,
      });
      stampBottomY += 7.5;
    } else {
      stampBottomY += 3;
    }

    if (rec.status === 'Approved') {
      const servedY = stampBottomY + 2;
      const servedDate = formatStampDate(meta.approvedAt || rec.recordDate);
      drawStampBox(stampX, servedY, stampW, stampH, 'SERVED', servedDate);
      stampBottomY = servedY + stampH;
    }

    doc.setDrawColor(90, 90, 90);
    doc.setTextColor(25, 25, 25);
  }

  const termsRows = [
    ['', 'VAT Inclusive'],
    ['Terms of Payment', isRefill ? '30 Days' : '50% DP & 50% UD'],
    ['Delivery Lead Time', 'As Agreed'],
    ['Quotation Validity', '30 Days'],
  ];

  nextY += 4.5;
  termsRows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    if (label) doc.text(label, margin, nextY);
    doc.setFont('helvetica', 'normal');
    doc.text(`: ${val}`, margin + 35, nextY);
    nextY += 4.1;
  });

  // Closing Paragraph
  nextY += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.text(
    'Thank you for the opportunity to quote in the above subject and we trust that this quotation will meet your kind approval. Please do not hesitate to call us, for any inquiries and clarification regarding this matter.',
    margin,
    nextY,
    { maxWidth: pageWidth - margin * 2 }
  );

  // Signatories Block
  const sigY = Math.max(nextY + 18, stampBottomY ? stampBottomY + 10 : 0, 232);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Prepared by:', margin, sigY);
  doc.text('Approved by:', pageWidth / 2 + 12, sigY);

  doc.setFont('helvetica', 'bold');
  doc.text(
    preparedByName || 'Sales Marketing Staff',
    margin,
    sigY + 12
  );
  doc.text('Clarissa C. Austria, MBA', pageWidth / 2 + 12, sigY + 12);

  doc.setFont('helvetica', 'normal');
  doc.text('Sales Marketing Staff', margin, sigY + 16);
  doc.text('Finance / Admin HR', pageWidth / 2 + 12, sigY + 16);

  // Footer Office Boxes
  const footerY = 262;
  const boxWidth = (pageWidth - margin * 2 - 8) / 2;
  doc.setDrawColor(143, 7, 31);
  doc.setLineWidth(0.3);
  doc.rect(margin, footerY, boxWidth, 23);
  doc.rect(margin + boxWidth + 8, footerY, boxWidth, 23);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(35, 35, 35);
  doc.text(
    'Plant Office: Blk. 7-A Lot 34 Mainit St. Brgy.',
    margin + 2.5,
    footerY + 4.5
  );
  doc.setFont('helvetica', 'normal');
  doc.text('Gawaran Phase 1 Springville Heights,', margin + 2.5, footerY + 8.5);
  doc.text('Molino Bacoor Cavite', margin + 2.5, footerY + 12.5);
  doc.text('Tel No: (046) 502-7920', margin + 2.5, footerY + 16.5);
  doc.text('Telefax No: (02) 659-2030', margin + 2.5, footerY + 20.5);

  const rightBoxX = margin + boxWidth + 10.5;
  doc.setFont('helvetica', 'bold');
  doc.text(
    'Main Office: Alabang Corporate Center KM. 25',
    rightBoxX,
    footerY + 4.5
  );
  doc.setFont('helvetica', 'normal');
  doc.text('West Service Road Cupang Muntinlupa City', rightBoxX, footerY + 8.5);
  doc.text('Tel No.: (02) 809-2750/ 809-4889', rightBoxX, footerY + 12.5);
  doc.text('Telefax No: (02) 809-4889', rightBoxX, footerY + 16.5);

  const refSlug = (rec.referenceNo || rec.id).replace(/[^a-z0-9-_]/gi, '-');
  doc.save(
    withStamp
      ? `lgchem-quotation-${refSlug}-stamped.pdf`
      : `lgchem-quotation-${refSlug}.pdf`
  );
}
