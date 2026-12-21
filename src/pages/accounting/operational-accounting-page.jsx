import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportArSalesInvoicePdf } from '@/utils/accounting-invoice-pdf';
import {
  Building2,
  Download,
  Edit3,
  FileText,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { DepartmentEditModal } from '@/components/departments/department-edit-modal';
import {
  OPERATIONAL_ACCOUNTING_CONFIG,
  buildLegacySeedMetadata,
  buildRecordDetailRows,
  computeLedgerSettlement,
  deriveAgingBucketFromDueDate,
  formatPdfPhp,
  formatPhp,
  generateNextReferenceNo,
  getArBillingDetails,
  getCurrentMonthPeriod,
  getManilaToday,
  getManilaYear,
} from '@/config/operational-accounting-config';
import {
  createDepartmentRecord,
  deleteDepartmentRecord,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import {
  formatArSyncNotice,
  syncArPaymentToPortals,
} from '@/services/ar-reconciliation-sync';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/operational-accounting.css';

function buildInitialMeta(extraFields) {
  const initial = {};
  extraFields.forEach((field) => {
    if (typeof field.defaultValue === 'function') {
      initial[field.key] = field.defaultValue();
    } else if (field.defaultValue !== undefined) {
      initial[field.key] = String(field.defaultValue);
    } else {
      initial[field.key] =
        field.type === 'select' && field.options?.length
          ? field.options[0]
          : '';
    }
  });
  return initial;
}

function exportOperationalCsv(config, records) {
  const fieldsToExport = config.exportFields || config.extraFields;
  const extraHeaders = fieldsToExport.map((f) => f.label.replace(' (PHP)', ''));
  const isAr = config.slug === 'accounts-receivable';
  const arContactHeaders = isAr
    ? [
        'Attention',
        'Mobile',
        'Email',
        'Location',
        'Line Items',
        'Payment Terms',
        'Payment Ref',
        'Order / Quote Ref',
      ]
    : [];
  const hasSettlement = Boolean(config.computeExportSummary);
  const headers = [
    'ID',
    'Reference No',
    config.titleLabel,
    'Category',
    'Division',
    config.amountLabel,
    ...extraHeaders,
    ...arContactHeaders,
    ...(hasSettlement ? ['Balance Due (PHP)', 'Standing'] : []),
    'Status',
    'Date',
    'Notes',
  ];

  const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = records.map((rec) => {
    const metaCells = fieldsToExport.map((f) => {
      const val = rec.metadata?.[f.key];
      if (val === undefined || val === null || val === '') return '';
      if (f.type === 'percent') return `${Number(val).toFixed(2)}%`;
      return f.type === 'number' && f.label.includes('PHP')
        ? Number(val).toFixed(2)
        : String(val);
    });

    const arContactMap = isAr
      ? Object.fromEntries(getArBillingDetails(rec).map((d) => [d.key, d.value]))
      : null;
    const arContactCells = isAr
      ? [
          arContactMap.attnPerson || '',
          arContactMap.clientMobile || '',
          arContactMap.clientEmail || '',
          arContactMap.clientLocation || '',
          arContactMap.lineItems || '',
          arContactMap.paymentTerms || '',
          arContactMap.paymentReference || '',
          arContactMap.sourceRef || '',
        ]
      : [];

    const summary = hasSettlement ? config.computeExportSummary(rec) : null;

    return [
      rec.id,
      rec.referenceNo || '',
      rec.title || '',
      rec.category || '',
      rec.division || config.title,
      Number(rec.amount || 0).toFixed(2),
      ...metaCells,
      ...arContactCells,
      ...(summary
        ? [Number(summary.balanceDue || 0).toFixed(2), summary.overdueLabel]
        : []),
      rec.status || '',
      rec.recordDate || '',
      rec.notes || '',
    ]
      .map(escapeCell)
      .join(',');
  });

  const csv = [headers.map(escapeCell).join(','), ...rows].join('\r\n');
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lgchem-${config.slug}-${getManilaToday()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function sanitizeFileSegment(value, fallback = 'record') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

function formatManilaTimestamp(ms) {
  if (!ms || Number.isNaN(Number(ms))) return 'Not recorded';
  return new Date(Number(ms)).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function exportSingleRecordCsv(divisionTitle, config, rec) {
  const detail = buildRecordDetailRows(divisionTitle, rec);
  const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const pairs = [
    ['Company', 'LGChem Trading & Manufacturing'],
    ['Report Type', detail.voucherHeading],
    ['Generated At (Manila)', formatManilaTimestamp(Date.now())],
    ['', ''],
    ['--- DOCUMENT IDENTIFICATION ---', ''],
    ['System Record ID', rec.id || ''],
    ['Reference Number', rec.referenceNo || 'N/A'],
    ['Division', rec.division || config.title],
    [config.titleLabel, rec.title || ''],
    ['Category', rec.category || ''],
    ['Record Date', rec.recordDate || ''],
    ['Workflow Status', rec.status || ''],
    ['Primary Amount (PHP)', Number(rec.amount || 0).toFixed(2)],
    ['Created Timestamp', formatManilaTimestamp(rec.createdAt)],
    ['Last Updated Timestamp', formatManilaTimestamp(rec.updatedAt)],
    ['', ''],
    ['--- FINANCIAL & OPERATIONAL BREAKDOWN ---', ''],
    ...detail.rows,
    ['', ''],
    ['--- REMARKS & AUDIT NOTES ---', ''],
    ['Notes', rec.notes || 'No additional remarks recorded.'],
  ];

  const csvLines = [
    ['Field', 'Value'].map(escapeCell).join(','),
    ...pairs.map(([k, v]) => [k, v].map(escapeCell).join(',')),
  ].join('\r\n');

  const refSlug = sanitizeFileSegment(rec.referenceNo || rec.id);
  const blob = new Blob(['\uFEFF', csvLines], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lgchem-${config.slug}-${refSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportSingleRecordPdf(divisionTitle, config, rec) {
  if (divisionTitle === 'Accounts Receivable (AR)') {
    void exportArSalesInvoicePdf(rec);
    return;
  }

  const detail = buildRecordDetailRows(divisionTitle, rec);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Compact brand top banner (fits comfortably on 1 A4 page)
  doc.setFillColor(210, 10, 46);
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text('LGCHEM TRADING & MANUFACTURING', 14, 9.5);
  doc.setFontSize(8);
  doc.text(
    'West Service Road, Alabang, Muntinlupa City, Metro Manila  |  0917 133 3207  |  lgchemt@gmail.com',
    14,
    16
  );

  // Voucher heading & reference metadata
  doc.setTextColor(143, 7, 31);
  doc.setFontSize(11.5);
  doc.text(detail.voucherHeading, 14, 30);

  doc.setTextColor(80, 80, 80);
  doc.setFontSize(8.5);
  doc.text(
    `Division: ${config.title}   |   Ref #: ${rec.referenceNo || 'N/A'}   |   Generated: ${formatManilaTimestamp(Date.now())}`,
    14,
    35.5
  );

  const tableMargins = { left: 14, right: 14, top: 10, bottom: 10 };

  autoTable(doc, {
    startY: 39.5,
    margin: tableMargins,
    pageBreak: 'avoid',
    head: [['1. Document Identification & Audit Metadata', 'Details']],
    body: [
      ['Reference Number', rec.referenceNo || '—'],
      ['System Record ID', rec.id || '—'],
      ['Operational Division', rec.division || config.title],
      [config.titleLabel, rec.title || '—'],
      ['Category', rec.category || '—'],
      [
        'Record Date & Workflow Status',
        `${rec.recordDate || '—'}   |   Status: ${rec.status || '—'}`,
      ],
      [config.amountLabel, formatPdfPhp(rec.amount)],
      [
        'Audit Timestamps (Manila)',
        `Created: ${formatManilaTimestamp(rec.createdAt)}   |   Updated: ${formatManilaTimestamp(rec.updatedAt)}`,
      ],
    ],
    headStyles: { fillColor: [143, 7, 31], cellPadding: 2.2, fontSize: 8.5 },
    styles: { fontSize: 8.3, cellPadding: 2.0, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold' },
      1: { cellWidth: 'auto' },
    },
  });

  const nextY = (doc.lastAutoTable?.finalY || 102) + 4.5;
  autoTable(doc, {
    startY: nextY,
    margin: tableMargins,
    pageBreak: 'avoid',
    head: [
      ['2. Financial & Operational Breakdown', 'Computed Value / Standing'],
    ],
    body: detail.rows,
    headStyles: { fillColor: [210, 10, 46], cellPadding: 2.2, fontSize: 8.5 },
    styles: { fontSize: 8.3, cellPadding: 2.0, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold' },
      1: { cellWidth: 'auto' },
    },
  });

  const notesY = (doc.lastAutoTable?.finalY || 162) + 4.5;
  const rawNotes = String(rec.notes || '')
    .replace(/\s+/g, ' ')
    .trim();
  const normalizedNotes =
    rawNotes || 'No additional remarks recorded for this entry.';

  // Cap wrapped lines dynamically to remaining 1-page budget above signatory block
  doc.setFontSize(8.3);
  const availableNotesMm = Math.max(18, 246 - (notesY + 8));
  const maxLines = Math.max(2, Math.floor(availableNotesMm / 3.8));
  const wrappedLines = doc.splitTextToSize(normalizedNotes, 175);
  const singlePageNotes =
    wrappedLines.length > maxLines
      ? `${wrappedLines.slice(0, maxLines).join(' ').slice(0, -4)}...`
      : normalizedNotes;

  autoTable(doc, {
    startY: notesY,
    margin: tableMargins,
    pageBreak: 'avoid',
    head: [['3. Remarks & Audit Trail Notes']],
    body: [[singlePageNotes]],
    headStyles: { fillColor: [95, 65, 72], cellPadding: 2.2, fontSize: 8.5 },
    styles: { fontSize: 8.3, cellPadding: 2.4, overflow: 'linebreak' },
  });

  // Safety guard: trim any accidental overflow page so output is strictly 1 page
  while (doc.getNumberOfPages() > 1) {
    doc.deletePage(doc.getNumberOfPages());
  }

  // Signatory block anchored cleanly on page 1
  const sigY = Math.min(
    274,
    Math.max(248, (doc.lastAutoTable?.finalY || 210) + 18)
  );
  doc.setDrawColor(170, 145, 152);
  doc.line(14, sigY, 66, sigY);
  doc.line(79, sigY, 131, sigY);
  doc.line(144, sigY, 196, sigY);

  doc.setFontSize(8.2);
  doc.setTextColor(70, 70, 70);
  doc.text('Prepared By (Accounting)', 14, sigY + 4.5);
  doc.text('Checked & Verified By', 79, sigY + 4.5);
  doc.text('Approved By (Management)', 144, sigY + 4.5);

  const refSlug = sanitizeFileSegment(rec.referenceNo || rec.id);
  doc.save(`lgchem-${config.slug}-${refSlug}.pdf`);
}

export function OperationalAccountingPage({ divisionTitle }) {
  const config =
    OPERATIONAL_ACCOUNTING_CONFIG[divisionTitle] ||
    OPERATIONAL_ACCOUNTING_CONFIG['Accounts Receivable (AR)'];

  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [agingFilter, setAgingFilter] = useState('all');
  const [entrySideFilter, setEntrySideFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState(() =>
    config.defaultCurrentMonth ? getCurrentMonthPeriod() : ''
  );
  const [dayFilter, setDayFilter] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [confirmingStatus, setConfirmingStatus] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formNotice, setFormNotice] = useState(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(config.categories[0]);
  const [referenceNo, setReferenceNo] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState(config.statuses[0]);
  const [recordDate, setRecordDate] = useState(getManilaToday);
  const [notes, setNotes] = useState('');
  const [meta, setMeta] = useState(() => buildInitialMeta(config.extraFields));

  const seededDivisionsRef = useRef(new Set());
  const formRef = useRef(null);
  const titleInputRef = useRef(null);
  const noticeTimerRef = useRef(null);

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, []);

  const showNotice = useCallback(
    (tone, message, autoDismiss = tone !== 'danger') => {
      clearNoticeTimer();
      setFormNotice({ tone, message });
      if (autoDismiss) {
        noticeTimerRef.current = window.setTimeout(() => {
          setFormNotice(null);
          noticeTimerRef.current = null;
        }, 3600);
      }
    },
    [clearNoticeTimer]
  );

  useEffect(() => {
    const formPreviewSummary =
    formPreviewPills.length > 0 ? (
      <div className="dept-inline-pills" aria-live="polite">
        {formPreviewPills.map((pill) => (
          <span
            key={pill.label}
            className="dept-inline-pill"
            data-tone={pill.tone}
          >
            {pill.label}
          </span>
        ))}
      </div>
    ) : null;

  function renderRecordFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="opTitle">{config.titleLabel}</label>
          <input
            ref={titleInputRef}
            id="opTitle"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opCategory">Category</label>
          <select
            id="opCategory"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {config.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opRef">Reference #</label>
          <input
            id="opRef"
            type="text"
            maxLength={80}
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-${getManilaYear()}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opAmount">
            {config.amountLabel}
            {isAmountComputed ? ' (Auto)' : ''}
          </label>
          <input
            id="opAmount"
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={displayAmountValue}
            readOnly={isAmountComputed}
            onChange={
              isAmountComputed ? undefined : (e) => setAmount(e.target.value)
            }
            placeholder={isAmountComputed ? 'Auto-computed' : '0.00'}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opStatus">Status</label>
          <select
            id="opStatus"
            value={status}
            onChange={(e) => handleFormStatusChange(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opDate">Record Date</label>
          <input
            id="opDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`opMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`opMeta-${field.key}`}
                value={meta[field.key] ?? ''}
                onChange={(e) => handleMetaChange(field, e.target.value)}
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`opMeta-${field.key}`}
                type={field.type}
                min={field.type === 'number' ? '0' : undefined}
                max={
                  field.type === 'number' ? '999999999999.99' : undefined
                }
                step={field.type === 'number' ? '0.01' : undefined}
                maxLength={field.type === 'text' ? 180 : undefined}
                value={meta[field.key] ?? ''}
                readOnly={Boolean(field.readOnly)}
                onChange={
                  field.readOnly
                    ? undefined
                    : (e) => handleMetaChange(field, e.target.value)
                }
                placeholder={field.placeholder || ''}
              />
            )}
            {field.hint && (
              <small
                style={{
                  marginTop: 4,
                  display: 'block',
                  fontSize: 11.5,
                  color: 'var(--color-text-muted)',
                }}
              >
                {field.hint}
              </small>
            )}
          </div>
        ))}

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="opNotes">Notes</label>
          <input
            id="opNotes"
            type="text"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks, voucher #, or audit reference..."
          />
        </div>
      </div>
    );
  }

  return () => clearNoticeTimer();
  }, [clearNoticeTimer]);

  useEffect(() => {
    if (!confirmDeleteId) return undefined;
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setConfirmDeleteId(null);
      }
    }
    document.addEventListener('keydown', handleEscape);
    const formPreviewSummary =
    formPreviewPills.length > 0 ? (
      <div className="dept-inline-pills" aria-live="polite">
        {formPreviewPills.map((pill) => (
          <span
            key={pill.label}
            className="dept-inline-pill"
            data-tone={pill.tone}
          >
            {pill.label}
          </span>
        ))}
      </div>
    ) : null;

  function renderRecordFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="opTitle">{config.titleLabel}</label>
          <input
            ref={titleInputRef}
            id="opTitle"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opCategory">Category</label>
          <select
            id="opCategory"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {config.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opRef">Reference #</label>
          <input
            id="opRef"
            type="text"
            maxLength={80}
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-${getManilaYear()}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opAmount">
            {config.amountLabel}
            {isAmountComputed ? ' (Auto)' : ''}
          </label>
          <input
            id="opAmount"
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={displayAmountValue}
            readOnly={isAmountComputed}
            onChange={
              isAmountComputed ? undefined : (e) => setAmount(e.target.value)
            }
            placeholder={isAmountComputed ? 'Auto-computed' : '0.00'}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opStatus">Status</label>
          <select
            id="opStatus"
            value={status}
            onChange={(e) => handleFormStatusChange(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opDate">Record Date</label>
          <input
            id="opDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`opMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`opMeta-${field.key}`}
                value={meta[field.key] ?? ''}
                onChange={(e) => handleMetaChange(field, e.target.value)}
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`opMeta-${field.key}`}
                type={field.type}
                min={field.type === 'number' ? '0' : undefined}
                max={
                  field.type === 'number' ? '999999999999.99' : undefined
                }
                step={field.type === 'number' ? '0.01' : undefined}
                maxLength={field.type === 'text' ? 180 : undefined}
                value={meta[field.key] ?? ''}
                readOnly={Boolean(field.readOnly)}
                onChange={
                  field.readOnly
                    ? undefined
                    : (e) => handleMetaChange(field, e.target.value)
                }
                placeholder={field.placeholder || ''}
              />
            )}
            {field.hint && (
              <small
                style={{
                  marginTop: 4,
                  display: 'block',
                  fontSize: 11.5,
                  color: 'var(--color-text-muted)',
                }}
              >
                {field.hint}
              </small>
            )}
          </div>
        ))}

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="opNotes">Notes</label>
          <input
            id="opNotes"
            type="text"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks, voucher #, or audit reference..."
          />
        </div>
      </div>
    );
  }

  return () => document.removeEventListener('keydown', handleEscape);
  }, [confirmDeleteId]);

  useEffect(() => {
    clearNoticeTimer();
    setEditingId(null);
    setIsFormOpen(false);
    setConfirmDeleteId(null);
    setPendingStatusChange(null);
    setFormNotice(null);
    setSearch('');
    setStatusFilter('all');
    setAgingFilter('all');
    setEntrySideFilter('all');
    setMonthFilter(config.defaultCurrentMonth ? getCurrentMonthPeriod() : '');
    setDayFilter('');
    setTitle('');
    setCategory(config.categories[0]);
    setReferenceNo('');
    setAmount('');
    setStatus(config.statuses[0]);
    setRecordDate(getManilaToday());
    setNotes('');
    setMeta(buildInitialMeta(config.extraFields));
  }, [divisionTitle, config, clearNoticeTimer]);

  useEffect(() => {
    let active = true;
    listDepartmentRecords('accounting', divisionTitle)
      .then(async (data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];

        if (!isApiConfigured()) {
          if (
            list.length === 0 &&
            config.seedRecords?.length &&
            !seededDivisionsRef.current.has(divisionTitle)
          ) {
            seededDivisionsRef.current.add(divisionTitle);
            const today = getManilaToday();
            const created = [];
            for (const seed of config.seedRecords) {
              const entry = await createDepartmentRecord('accounting', {
                ...seed,
                division: divisionTitle,
                recordDate: seed.recordDate || today,
              });
              created.push(entry);
            }
            if (active) setRecords(created);
            return;
          }

          const legacyMap = buildLegacySeedMetadata();
          const enriched = await Promise.all(
            list.map(async (item) => {
              if (!item.metadata && legacyMap[item.id]) {
                const updated = await updateDepartmentRecord(
                  'accounting',
                  item.id,
                  { metadata: legacyMap[item.id] }
                );
                return updated || { ...item, metadata: legacyMap[item.id] };
              }
              return item;
            })
          );
          if (active) setRecords(enriched);
          return;
        }

        setRecords(list);
      })
      .catch(() => {
        if (active) setRecords([]);
      });

    const formPreviewSummary =
    formPreviewPills.length > 0 ? (
      <div className="dept-inline-pills" aria-live="polite">
        {formPreviewPills.map((pill) => (
          <span
            key={pill.label}
            className="dept-inline-pill"
            data-tone={pill.tone}
          >
            {pill.label}
          </span>
        ))}
      </div>
    ) : null;

  function renderRecordFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="opTitle">{config.titleLabel}</label>
          <input
            ref={titleInputRef}
            id="opTitle"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opCategory">Category</label>
          <select
            id="opCategory"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {config.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opRef">Reference #</label>
          <input
            id="opRef"
            type="text"
            maxLength={80}
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-${getManilaYear()}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opAmount">
            {config.amountLabel}
            {isAmountComputed ? ' (Auto)' : ''}
          </label>
          <input
            id="opAmount"
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={displayAmountValue}
            readOnly={isAmountComputed}
            onChange={
              isAmountComputed ? undefined : (e) => setAmount(e.target.value)
            }
            placeholder={isAmountComputed ? 'Auto-computed' : '0.00'}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opStatus">Status</label>
          <select
            id="opStatus"
            value={status}
            onChange={(e) => handleFormStatusChange(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opDate">Record Date</label>
          <input
            id="opDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`opMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`opMeta-${field.key}`}
                value={meta[field.key] ?? ''}
                onChange={(e) => handleMetaChange(field, e.target.value)}
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`opMeta-${field.key}`}
                type={field.type}
                min={field.type === 'number' ? '0' : undefined}
                max={
                  field.type === 'number' ? '999999999999.99' : undefined
                }
                step={field.type === 'number' ? '0.01' : undefined}
                maxLength={field.type === 'text' ? 180 : undefined}
                value={meta[field.key] ?? ''}
                readOnly={Boolean(field.readOnly)}
                onChange={
                  field.readOnly
                    ? undefined
                    : (e) => handleMetaChange(field, e.target.value)
                }
                placeholder={field.placeholder || ''}
              />
            )}
            {field.hint && (
              <small
                style={{
                  marginTop: 4,
                  display: 'block',
                  fontSize: 11.5,
                  color: 'var(--color-text-muted)',
                }}
              >
                {field.hint}
              </small>
            )}
          </div>
        ))}

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="opNotes">Notes</label>
          <input
            id="opNotes"
            type="text"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks, voucher #, or audit reference..."
          />
        </div>
      </div>
    );
  }

  return () => {
      active = false;
    };
  }, [divisionTitle, config]);

  useEffect(() => {
    if (isApiConfigured()) return undefined;
    let active = true;

    const refreshRecords = () => {
      listDepartmentRecords('accounting', divisionTitle)
        .then((data) => {
          if (active && Array.isArray(data)) {
            setRecords(data);
          }
        })
        .catch(() => {
          // Non-blocking refresh
        });
    };

    const handleStorage = (event) => {
      if (!event.key || event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        refreshRecords();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', refreshRecords);

    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', refreshRecords);
    };
  }, [divisionTitle]);

  const periodScopedRecords = useMemo(() => {
    if (!config.supportsPeriodFilter) return records;
    return records.filter((rec) => {
      if (dayFilter) {
        return rec.recordDate === dayFilter;
      }
      if (monthFilter) {
        const metaPeriod = String(rec.metadata?.fiscalPeriod || '').trim();
        const recPeriod = /^\d{4}-\d{2}$/.test(metaPeriod)
          ? metaPeriod
          : String(rec.recordDate || '').slice(0, 7);
        return recPeriod === monthFilter;
      }
      return true;
    });
  }, [records, config.supportsPeriodFilter, monthFilter, dayFilter]);

  const kpis = useMemo(
    () => config.computeKpis(periodScopedRecords),
    [config, periodScopedRecords]
  );

  const editingRecord = useMemo(
    () => (editingId ? records.find((r) => r.id === editingId) || null : null),
    [editingId, records]
  );

  const displayAmountValue = useMemo(() => {
    if (config.computedAmountFromMeta) {
      const val = config.computedAmountFromMeta(meta);
      const hasInput = meta.grossPay !== '' || meta.deductions !== '';
      return hasInput ? val.toFixed(2) : '';
    }
    return amount;
  }, [config, meta, amount]);

  const formPreviewPills = useMemo(() => {
    if (!config.computeFormPreview) return [];
    const hasRelevantInput =
      Boolean(amount) ||
      Boolean(meta.paidAmount) ||
      Boolean(meta.grossPay) ||
      Boolean(meta.deductions) ||
      Boolean(meta.forecastAmount);
    if (!hasRelevantInput) return [];
    return config.computeFormPreview({
      amount: displayAmountValue,
      category,
      status,
      meta,
    });
  }, [config, amount, displayAmountValue, category, status, meta]);

  const defaultMonthFilter = config.defaultCurrentMonth
    ? getCurrentMonthPeriod()
    : '';
  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    (config.supportsAgingFilter && agingFilter !== 'all') ||
    (config.supportsEntrySideFilter && entrySideFilter !== 'all') ||
    (config.supportsPeriodFilter &&
      (monthFilter !== defaultMonthFilter || Boolean(dayFilter)));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodScopedRecords.filter((rec) => {
      const metaValues = rec.metadata
        ? Object.values(rec.metadata).join(' ').toLowerCase()
        : '';
      const matchesSearch =
        !q ||
        (rec.title || '').toLowerCase().includes(q) ||
        (rec.referenceNo || '').toLowerCase().includes(q) ||
        (rec.category || '').toLowerCase().includes(q) ||
        (rec.notes || '').toLowerCase().includes(q) ||
        metaValues.includes(q);
      const matchesStatus =
        statusFilter === 'all' || rec.status === statusFilter;

      if (!matchesSearch || !matchesStatus) return false;

      if (config.supportsAgingFilter && agingFilter !== 'all') {
        const s = computeLedgerSettlement(rec, config.settledStatuses || []);
        if (agingFilter === 'overdue') {
          return s.isOverdue;
        }
        return s.agingBucket === agingFilter;
      }

      if (config.supportsEntrySideFilter && entrySideFilter !== 'all') {
        const side = rec.metadata?.entrySide || 'Debit';
        return side === entrySideFilter;
      }

      return true;
    });
  }, [
    periodScopedRecords,
    search,
    statusFilter,
    agingFilter,
    entrySideFilter,
    config,
  ]);

  const filteredSubtotal = useMemo(
    () =>
      filtered.reduce(
        (sum, rec) =>
          rec.status === 'Void' ? sum : sum + Math.max(0, Number(rec.amount || 0)),
        0
      ),
    [filtered]
  );

  function resetFilters() {
    setSearch('');
    setStatusFilter('all');
    setAgingFilter('all');
    setEntrySideFilter('all');
    setMonthFilter(config.defaultCurrentMonth ? getCurrentMonthPeriod() : '');
    setDayFilter('');
  }

  function resetForm(clearNotice = false) {
    setEditingId(null);
    if (clearNotice) {
      clearNoticeTimer();
      setFormNotice(null);
    }
    setTitle('');
    setCategory(config.categories[0]);
    setReferenceNo('');
    setAmount('');
    setStatus(config.statuses[0]);
    setRecordDate(getManilaToday());
    setNotes('');
    setMeta(buildInitialMeta(config.extraFields));
  }

  function handleFormStatusChange(nextStatus) {
    setStatus(nextStatus);
    if (!config.settledStatuses) return;

    if (config.settledStatuses.includes(nextStatus)) {
      const numeric = Math.max(0, Number(amount || 0));
      setMeta((prev) => ({
        ...prev,
        paidAmount: numeric > 0 ? String(numeric) : prev.paidAmount,
        agingBucket: 'Current',
      }));
    } else if (nextStatus !== 'Partial Paid' && nextStatus !== 'Void') {
      setMeta((prev) => ({
        ...prev,
        paidAmount: '0',
        agingBucket: prev.dueDate
          ? deriveAgingBucketFromDueDate(prev.dueDate)
          : 'Current',
      }));
    }
  }

  function handleMetaChange(field, nextValue) {
    setMeta((prev) => {
      const updated = { ...prev, [field.key]: nextValue };
      if (
        config.autoAgingFromDueDate &&
        field.key === 'dueDate' &&
        nextValue
      ) {
        updated.agingBucket = deriveAgingBucketFromDueDate(nextValue);
      }
      return updated;
    });
  }

  function handleStartEdit(rec) {
    setConfirmDeleteId(null);
    setEditingId(rec.id);
    clearNoticeTimer();
    setFormNotice(null);
    setTitle(rec.title || '');
    setCategory(
      config.categories.includes(rec.category)
        ? rec.category
        : config.categories[0]
    );
    setReferenceNo(rec.referenceNo || '');
    setAmount(rec.amount !== undefined ? String(rec.amount) : '');
    setStatus(
      config.statuses.includes(rec.status) ? rec.status : config.statuses[0]
    );
    setRecordDate(rec.recordDate || getManilaToday());
    setNotes(rec.notes || '');

    const nextMeta = buildInitialMeta(config.extraFields);
    if (rec.metadata) {
      config.extraFields.forEach((f) => {
        if (rec.metadata[f.key] !== undefined && rec.metadata[f.key] !== null) {
          nextMeta[f.key] = String(rec.metadata[f.key]);
        }
      });
    } else if (config.computedAmountFromMeta && rec.amount !== undefined) {
      nextMeta.grossPay = String(rec.amount);
      nextMeta.deductions = '0';
    }
    setMeta(nextMeta);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;

    if (config.validateSubmission) {
      const validationError = config.validateSubmission({
        amount,
        category,
        status,
        meta,
      });
      if (validationError) {
        showNotice('danger', validationError, false);
        return;
      }
    }

    const numericAmount = Math.max(0, Number(amount || 0));
    if (
      config.settledStatuses &&
      meta.paidAmount !== '' &&
      meta.paidAmount !== undefined &&
      Number(meta.paidAmount) > numericAmount
    ) {
      showNotice(
        'danger',
        'Paid amount cannot exceed the total document amount.',
        false
      );
      return;
    }

    setSaving(true);
    clearNoticeTimer();
    setFormNotice(null);
    try {
      let finalAmount = numericAmount;
      let normalizedMeta = {};

      if (config.finalizePayload) {
        const finalized = config.finalizePayload({
          amount: numericAmount,
          category,
          status,
          meta,
        });
        finalAmount = finalized.amount;
        normalizedMeta = finalized.metadata;
      } else {
        config.extraFields.forEach((f) => {
          const raw = meta[f.key];
          normalizedMeta[f.key] =
            f.type === 'number' && raw !== ''
              ? Math.max(0, Number(raw) || 0)
              : raw || '';
        });

        if (
          config.settledStatuses?.includes(status) &&
          normalizedMeta.paidAmount !== undefined
        ) {
          normalizedMeta.paidAmount = finalAmount;
        }
      }

      const resolvedRef =
        referenceNo.trim() ||
        generateNextReferenceNo(config.referencePrefix, records);

      const mergedMetadata = editingRecord?.metadata
        ? { ...editingRecord.metadata, ...normalizedMeta }
        : normalizedMeta;

      const payload = {
        division: divisionTitle,
        title: title.trim(),
        category,
        referenceNo: resolvedRef,
        amount: finalAmount,
        status,
        recordDate,
        notes: notes.trim(),
        metadata: mergedMetadata,
      };

      if (editingId) {
        const updated = await updateDepartmentRecord(
          'accounting',
          editingId,
          payload
        );
        let noticeMessage = `Updated ${config.entityLabel.toLowerCase()} ${resolvedRef}.`;
        if (updated) {
          setRecords((prev) =>
            prev.map((item) => (item.id === editingId ? updated : item))
          );
          if (divisionTitle === 'Accounts Receivable (AR)') {
            const syncResult = await syncArPaymentToPortals(
              updated,
              status,
              normalizedMeta.paidAmount ?? 0,
              normalizedMeta.voidReason || ''
            );
            noticeMessage = formatArSyncNotice(noticeMessage, syncResult);
          }
        }
        resetForm(false);
        showNotice('success', noticeMessage);
      } else {
        const created = await createDepartmentRecord('accounting', payload);
        setRecords((prev) => [created, ...prev]);
        resetForm(false);
        setIsFormOpen(false);
        showNotice(
          'success',
          `Added ${config.entityLabel.toLowerCase()} ${resolvedRef}.`
        );
      }
    } finally {
      setSaving(false);
    }
  }

  function requestStatusChange(rec, nextStatus) {
    if (!nextStatus || nextStatus === rec.status) return;
    const total = Math.max(0, Number(rec.amount || 0));
    const currentPaid = Math.max(0, Number(rec.metadata?.paidAmount || 0));
    const initialPaid =
      nextStatus === 'Partial Paid' && currentPaid > 0 && currentPaid < total
        ? String(currentPaid)
        : '';

    setPendingStatusChange({
      rec,
      nextStatus,
      paidAmountInput: initialPaid,
      voidReasonInput: '',
      error: '',
    });
  }

  async function handleConfirmStatusChange(e) {
    e.preventDefault();
    if (!pendingStatusChange) return;

    const { rec, nextStatus, paidAmountInput, voidReasonInput } =
      pendingStatusChange;
    const patch = { status: nextStatus };
    const cleanVoidReason = String(voidReasonInput || '').trim();

    if (nextStatus === 'Void' && !cleanVoidReason) {
      setPendingStatusChange((prev) =>
        prev
          ? {
              ...prev,
              error: 'Please enter a reason before voiding this record.',
            }
          : null
      );
      return;
    }

    if (nextStatus === 'Void') {
      const today = getManilaToday();
      const existingNotes = String(rec.notes || '').trim();
      const voidNote = `Voided (${today}): ${cleanVoidReason}`;
      patch.notes = existingNotes ? `${existingNotes} | ${voidNote}` : voidNote;
      patch.metadata = {
        ...(rec.metadata || {}),
        voidedAt: today,
        voidReason: cleanVoidReason,
      };
    }

    if (config.settledStatuses) {
      const total = Math.max(0, Number(rec.amount || 0));
      const dueDate = rec.metadata?.dueDate || '';
      const liveAging = dueDate
        ? deriveAgingBucketFromDueDate(dueDate)
        : rec.metadata?.agingBucket || 'Current';

      if (config.settledStatuses.includes(nextStatus)) {
        patch.metadata = {
          ...(rec.metadata || {}),
          paidAmount: total,
          agingBucket: 'Current',
        };
      } else if (nextStatus === 'Partial Paid') {
        const parsedPaid = Number(paidAmountInput);
        if (
          paidAmountInput === '' ||
          Number.isNaN(parsedPaid) ||
          parsedPaid <= 0 ||
          parsedPaid >= total
        ) {
          setPendingStatusChange((prev) =>
            prev
              ? {
                  ...prev,
                  error: `Enter a paid amount greater than ${formatPhp(0)} and less than ${formatPhp(total)}.`,
                }
              : null
          );
          return;
        }
        patch.metadata = {
          ...(rec.metadata || {}),
          paidAmount: Number(parsedPaid.toFixed(2)),
          agingBucket: liveAging,
        };
      } else if (nextStatus === 'Void') {
        patch.metadata = {
          ...(patch.metadata || {}),
          paidAmount: 0,
          agingBucket: 'Current',
        };
      } else {
        patch.metadata = {
          ...(rec.metadata || {}),
          paidAmount: 0,
          agingBucket: liveAging,
        };
      }
    }

    setConfirmingStatus(true);
    try {
      const updated = await updateDepartmentRecord('accounting', rec.id, patch);
      if (updated) {
        setRecords((prev) =>
          prev.map((item) => (item.id === rec.id ? updated : item))
        );
        let noticeMessage = `Marked ${rec.referenceNo || rec.title} as ${nextStatus}.`;
        if (divisionTitle === 'Accounts Receivable (AR)') {
          const syncResult = await syncArPaymentToPortals(
            updated,
            nextStatus,
            updated.metadata?.paidAmount ?? 0,
            cleanVoidReason
          );
          noticeMessage = formatArSyncNotice(noticeMessage, syncResult);
        }
        showNotice('success', noticeMessage);
      }
      setPendingStatusChange(null);
    } finally {
      setConfirmingStatus(false);
    }
  }

  async function handleConfirmDelete(rec) {
    await deleteDepartmentRecord('accounting', rec.id);
    setConfirmDeleteId(null);
    if (editingId === rec.id) resetForm(false);
    setRecords((prev) => prev.filter((item) => item.id !== rec.id));
    showNotice(
      'info',
      `Removed ${config.entityLabel.toLowerCase()} ${rec.referenceNo || rec.title}.`
    );
  }

  function handleExportPdf() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    doc.setFontSize(16);
    doc.setTextColor(143, 7, 31);
    doc.text(`LGChem Accounting — ${config.title}`, 14, 16);

    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      `${config.subtitle}  |  Generated: ${new Date().toLocaleString('en-PH')}`,
      14,
      22
    );

    const kpiLine = kpis
      .map((k) => `${k.label}: ${String(k.value).replace(/₱/g, 'PHP ')}`)
      .join('   |   ');
    doc.setFontSize(9.5);
    doc.setTextColor(40, 40, 40);
    doc.text(kpiLine, 14, 29);

    const fieldsToExport = config.exportFields || config.extraFields;
    const rows = filtered.map((rec) => {
      const details = fieldsToExport
        .map((f) => {
          const val = rec.metadata?.[f.key];
          if (val === undefined || val === null || val === '') return null;
          if (f.type === 'percent') {
            const num = Number(val);
            return `${f.label}: ${num > 0 ? '+' : ''}${num.toFixed(2)}%`;
          }
          const formatted =
            f.type === 'number' && f.label.includes('PHP')
              ? formatPdfPhp(val)
              : String(val);
          return `${f.label.replace(' (PHP)', '')}: ${formatted}`;
        })
        .filter(Boolean);

      if (divisionTitle === 'Accounts Receivable (AR)') {
        getArBillingDetails(rec).forEach((d) => {
          details.push(`${d.label}: ${d.value}`);
        });
      }

      if (config.computeExportSummary) {
        const summary = config.computeExportSummary(rec);
        details.push(`Balance Due: ${formatPdfPhp(summary.balanceDue)}`);
        details.push(summary.overdueLabel);
      } else if (config.computeRowBadges && !config.exportFields) {
        config.computeRowBadges(rec).forEach((b) => {
          details.push(String(b.label).replace(/₱/g, 'PHP '));
        });
      }

      return [
        rec.referenceNo || '—',
        rec.title,
        rec.category,
        details.join('; ') || '—',
        formatPdfPhp(rec.amount),
        rec.recordDate || '—',
        rec.status,
      ];
    });

    autoTable(doc, {
      startY: 34,
      head: [
        [
          'Ref #',
          config.titleLabel,
          'Category',
          'Operational Details & Standing',
          config.amountLabel,
          'Date',
          'Status',
        ],
      ],
      body:
        rows.length > 0
          ? rows
          : [
              [
                '—',
                `No ${config.entityLabel.toLowerCase()}s found`,
                '',
                '',
                '',
                '',
                '',
              ],
            ],
      headStyles: { fillColor: [210, 10, 46] },
      styles: {
        fontSize: 8.5,
        cellPadding: 2.5,
        overflow: 'linebreak',
      },
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 50 },
        2: { cellWidth: 32 },
        3: { cellWidth: 'auto' },
        4: { cellWidth: 34, halign: 'right' },
        5: { cellWidth: 22 },
        6: { cellWidth: 26 },
      },
    });

    doc.save(`lgchem-${config.slug}-${getManilaToday()}.pdf`);
  }

  const allStatuses = useMemo(() => {
    const set = new Set(config.statuses);
    records.forEach((r) => {
      if (r.status) set.add(r.status);
    });
    return [...set];
  }, [config.statuses, records]);

  const isAmountComputed = Boolean(config.computedAmountFromMeta);

  const formPreviewSummary =
    formPreviewPills.length > 0 ? (
      <div className="dept-inline-pills" aria-live="polite">
        {formPreviewPills.map((pill) => (
          <span
            key={pill.label}
            className="dept-inline-pill"
            data-tone={pill.tone}
          >
            {pill.label}
          </span>
        ))}
      </div>
    ) : null;

  function renderRecordFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="opTitle">{config.titleLabel}</label>
          <input
            ref={titleInputRef}
            id="opTitle"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opCategory">Category</label>
          <select
            id="opCategory"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {config.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opRef">Reference #</label>
          <input
            id="opRef"
            type="text"
            maxLength={80}
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-${getManilaYear()}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opAmount">
            {config.amountLabel}
            {isAmountComputed ? ' (Auto)' : ''}
          </label>
          <input
            id="opAmount"
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={displayAmountValue}
            readOnly={isAmountComputed}
            onChange={
              isAmountComputed ? undefined : (e) => setAmount(e.target.value)
            }
            placeholder={isAmountComputed ? 'Auto-computed' : '0.00'}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opStatus">Status</label>
          <select
            id="opStatus"
            value={status}
            onChange={(e) => handleFormStatusChange(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opDate">Record Date</label>
          <input
            id="opDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`opMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`opMeta-${field.key}`}
                value={meta[field.key] ?? ''}
                onChange={(e) => handleMetaChange(field, e.target.value)}
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`opMeta-${field.key}`}
                type={field.type}
                min={field.type === 'number' ? '0' : undefined}
                max={
                  field.type === 'number' ? '999999999999.99' : undefined
                }
                step={field.type === 'number' ? '0.01' : undefined}
                maxLength={field.type === 'text' ? 180 : undefined}
                value={meta[field.key] ?? ''}
                readOnly={Boolean(field.readOnly)}
                onChange={
                  field.readOnly
                    ? undefined
                    : (e) => handleMetaChange(field, e.target.value)
                }
                placeholder={field.placeholder || ''}
              />
            )}
            {field.hint && (
              <small
                style={{
                  marginTop: 4,
                  display: 'block',
                  fontSize: 11.5,
                  color: 'var(--color-text-muted)',
                }}
              >
                {field.hint}
              </small>
            )}
          </div>
        ))}

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="opNotes">Notes</label>
          <input
            id="opNotes"
            type="text"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks, voucher #, or audit reference..."
          />
        </div>
      </div>
    );
  }

  return (
    <DashboardView
      portalSubtitle={`Accounting Portal — ${config.title}`}
      canManageAnnouncements={false}
      showAnnouncements={false}
    >
      <div className="dept-module op-accounting-module">
        <section className="dept-card" aria-label={`${config.title} Overview`}>
          <div className="dept-header">
            <h3>
              <Building2 size={18} aria-hidden="true" /> {config.title}
            </h3>
            <span
              className="dept-mode-badge"
              data-connected={isApiConfigured() ? 'true' : 'false'}
            >
              <Plug size={12} aria-hidden="true" />
              {isApiConfigured()
                ? 'REST API Connected'
                : 'Local Demo Store (API-Ready)'}
            </span>
          </div>

          {formNotice && (
            <div
              className="dept-sync-notice"
              data-tone={formNotice.tone}
              role="status"
              aria-live="polite"
            >
              <span>{formNotice.message}</span>
              <button
                type="button"
                className="dept-sync-dismiss"
                onClick={() => {
                  clearNoticeTimer();
                  setFormNotice(null);
                }}
                aria-label="Dismiss notice"
                title="Dismiss message"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          )}

          <p
            style={{
              fontSize: 13,
              color: 'var(--color-text-muted)',
              margin: '0 0 14px',
            }}
          >
            {config.subtitle}
          </p>

          {config.supportsPeriodFilter && (
            <div
              className="dept-toolbar"
              style={{
                marginBottom: 14,
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--color-border)',
                background: 'var(--color-surface-alt, rgba(0, 0, 0, 0.02))',
                alignItems: 'center',
              }}
              aria-label="Period traceability controls"
            >
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--color-text-muted)',
                  marginRight: 'auto',
                }}
              >
                Showing KPIs &amp; Records:{' '}
                <strong style={{ color: 'var(--color-text)' }}>
                  {dayFilter
                    ? `Day ${dayFilter}`
                    : monthFilter
                      ? `Month ${monthFilter}`
                      : 'All Months (Overall)'}
                </strong>
              </span>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--color-text-muted)',
                }}
              >
                Month:
                <input
                  type="month"
                  aria-label="Filter by month"
                  title="Trace a specific month (resets to ₱0.00 on empty months)"
                  value={monthFilter}
                  onChange={(e) => {
                    setMonthFilter(e.target.value);
                    if (e.target.value) setDayFilter('');
                  }}
                />
              </label>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--color-text-muted)',
                }}
              >
                Day:
                <input
                  type="date"
                  aria-label="Filter by specific day"
                  title="Trace a specific day"
                  value={dayFilter}
                  onChange={(e) => {
                    setDayFilter(e.target.value);
                    if (e.target.value) {
                      setMonthFilter(e.target.value.slice(0, 7));
                    }
                  }}
                />
              </label>
              {(monthFilter !== getCurrentMonthPeriod() || dayFilter) && (
                <button
                  type="button"
                  className="dept-btn dept-btn-soft"
                  onClick={() => {
                    setMonthFilter(getCurrentMonthPeriod());
                    setDayFilter('');
                  }}
                  title="Jump back to current month"
                >
                  This Month
                </button>
              )}
              {(monthFilter || dayFilter) && (
                <button
                  type="button"
                  className="dept-btn dept-btn-soft"
                  onClick={() => {
                    setMonthFilter('');
                    setDayFilter('');
                  }}
                  title="Show saved entries across all months"
                >
                  All Months
                </button>
              )}
            </div>
          )}

          <div className="dept-kpi-grid">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="dept-kpi-card"
                data-tone={kpi.tone || undefined}
              >
                <small>{kpi.label}</small>
                <strong>{kpi.value}</strong>
              </div>
            ))}
          </div>

          {!editingId && (
            <div style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`dept-btn${isFormOpen ? ' dept-btn-soft' : ''}`}
                onClick={() => setIsFormOpen((prev) => !prev)}
                aria-expanded={isFormOpen}
              >
                {isFormOpen ? (
                  <>
                    <X size={14} aria-hidden="true" /> Hide Form
                  </>
                ) : (
                  <>
                    <Plus size={14} aria-hidden="true" /> New{' '}
                    {config.entityLabel}
                  </>
                )}
              </button>
            </div>
          )}

          {!editingId && isFormOpen && (
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              style={{ scrollMarginTop: 84 }}
            >
              {renderRecordFormFields()}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 16,
                }}
              >
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="submit" className="dept-btn" disabled={saving}>
                    <Plus size={14} aria-hidden="true" />{' '}
                    {saving ? 'Saving...' : `Add ${config.entityLabel}`}
                  </button>
                </div>

                {formPreviewSummary}
              </div>
            </form>
          )}

          <div className="dept-toolbar">
            <input
              type="search"
              placeholder="Search title, reference, category, or details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: 1, minWidth: 200 }}
            />
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              {allStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {config.supportsAgingFilter && (
              <select
                aria-label="Filter by aging or overdue standing"
                value={agingFilter}
                onChange={(e) => setAgingFilter(e.target.value)}
              >
                <option value="all">All Aging Buckets</option>
                <option value="overdue">Overdue Only</option>
                <option value="Current">Aging: Current</option>
                <option value="30d">Aging: 30d</option>
                <option value="60d">Aging: 60d</option>
                <option value="90d+">Aging: 90d+</option>
              </select>
            )}
            {config.supportsEntrySideFilter && (
              <select
                aria-label="Filter by journal entry side"
                value={entrySideFilter}
                onChange={(e) => setEntrySideFilter(e.target.value)}
              >
                <option value="all">All Sides (DR / CR)</option>
                <option value="Debit">Debit (DR) Only</option>
                <option value="Credit">Credit (CR) Only</option>
              </select>
            )}
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => exportOperationalCsv(config, filtered)}
              title="Export visible table rows to CSV"
            >
              <Download size={14} aria-hidden="true" /> Export CSV
            </button>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={handleExportPdf}
              title="Export visible table rows to PDF"
            >
              <FileText size={14} aria-hidden="true" /> Export PDF
            </button>
          </div>

          <div className="op-results-bar">
            <span className="op-results-meta">
              Showing <strong>{filtered.length}</strong> of{' '}
              <strong>{records.length}</strong>{' '}
              {records.length === 1 ? 'record' : 'records'}
              {filtered.length > 0 && (
                <>
                  {' '}
                  &middot; Active Subtotal:{' '}
                  <strong>{formatPhp(filteredSubtotal)}</strong>
                </>
              )}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                className="op-reset-link"
                onClick={resetFilters}
                title="Clear search and active dropdown filters"
              >
                <RefreshCw size={12} aria-hidden="true" /> Reset Filters
              </button>
            )}
          </div>

          <div className="dept-table-wrap">
            <table className="dept-table">
              <thead>
                <tr>
                  <th>Ref #</th>
                  <th>{config.titleLabel}</th>
                  <th>Category</th>
                  {divisionTitle === 'Accounts Receivable (AR)' ? (
                    <>
                      <th>Client &amp; Contact</th>
                      <th>Payment &amp; Aging</th>
                    </>
                  ) : (
                    <th>Details &amp; Standing</th>
                  )}
                  <th className="op-th-amount">
                    {config.amountLabel.replace(' (PHP)', '')}
                  </th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={divisionTitle === 'Accounts Receivable (AR)' ? 9 : 8}
                      className="dept-empty"
                    >
                      <div className="op-empty-state">
                        <p>
                          {records.length > 0 && hasActiveFilters
                            ? `No ${config.entityLabel.toLowerCase()}s match your active search or filters.`
                            : `No ${config.entityLabel.toLowerCase()}s recorded yet. Add your first entry above.`}
                        </p>
                        {records.length > 0 && hasActiveFilters && (
                          <button
                            type="button"
                            className="op-reset-link"
                            onClick={resetFilters}
                          >
                            <RefreshCw size={12} aria-hidden="true" /> Clear
                            Filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => {
                    const rowStatusOptions = config.statuses.includes(
                      rec.status
                    )
                      ? config.statuses
                      : [rec.status, ...config.statuses].filter(Boolean);
                    const rowBadges = config.computeRowBadges?.(rec) || [];
                    const isEditingRow = editingId === rec.id;
                    const isDeletingRow = confirmDeleteId === rec.id;
                    const rowClassName = isDeletingRow
                      ? 'op-row-deleting'
                      : isEditingRow
                        ? 'op-row-editing'
                        : undefined;

                    const formPreviewSummary =
    formPreviewPills.length > 0 ? (
      <div className="dept-inline-pills" aria-live="polite">
        {formPreviewPills.map((pill) => (
          <span
            key={pill.label}
            className="dept-inline-pill"
            data-tone={pill.tone}
          >
            {pill.label}
          </span>
        ))}
      </div>
    ) : null;

  function renderRecordFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="opTitle">{config.titleLabel}</label>
          <input
            ref={titleInputRef}
            id="opTitle"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opCategory">Category</label>
          <select
            id="opCategory"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {config.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opRef">Reference #</label>
          <input
            id="opRef"
            type="text"
            maxLength={80}
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-${getManilaYear()}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opAmount">
            {config.amountLabel}
            {isAmountComputed ? ' (Auto)' : ''}
          </label>
          <input
            id="opAmount"
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={displayAmountValue}
            readOnly={isAmountComputed}
            onChange={
              isAmountComputed ? undefined : (e) => setAmount(e.target.value)
            }
            placeholder={isAmountComputed ? 'Auto-computed' : '0.00'}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opStatus">Status</label>
          <select
            id="opStatus"
            value={status}
            onChange={(e) => handleFormStatusChange(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opDate">Record Date</label>
          <input
            id="opDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`opMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`opMeta-${field.key}`}
                value={meta[field.key] ?? ''}
                onChange={(e) => handleMetaChange(field, e.target.value)}
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`opMeta-${field.key}`}
                type={field.type}
                min={field.type === 'number' ? '0' : undefined}
                max={
                  field.type === 'number' ? '999999999999.99' : undefined
                }
                step={field.type === 'number' ? '0.01' : undefined}
                maxLength={field.type === 'text' ? 180 : undefined}
                value={meta[field.key] ?? ''}
                readOnly={Boolean(field.readOnly)}
                onChange={
                  field.readOnly
                    ? undefined
                    : (e) => handleMetaChange(field, e.target.value)
                }
                placeholder={field.placeholder || ''}
              />
            )}
            {field.hint && (
              <small
                style={{
                  marginTop: 4,
                  display: 'block',
                  fontSize: 11.5,
                  color: 'var(--color-text-muted)',
                }}
              >
                {field.hint}
              </small>
            )}
          </div>
        ))}

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="opNotes">Notes</label>
          <input
            id="opNotes"
            type="text"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks, voucher #, or audit reference..."
          />
        </div>
      </div>
    );
  }

  return (
                      <tr key={rec.id} className={rowClassName}>
                        <td className="op-col-ref">{rec.referenceNo || '—'}</td>
                        <td className="op-col-title">
                          <strong>{rec.title}</strong>
                          {rec.notes && (
                            <div className="op-row-notes">{rec.notes}</div>
                          )}
                        </td>
                        <td className="op-col-category">{rec.category}</td>
                        {divisionTitle === 'Accounts Receivable (AR)' ? (
                          <>
                            <td className="op-col-details op-col-client">
                              <div className="op-details-grid">
                                {rec.metadata?.counterparty && (
                                  <div className="op-detail-item op-detail-item--wide">
                                    <span className="op-detail-label">Customer:</span>
                                    <span className="op-detail-value">
                                      {rec.metadata.counterparty}
                                    </span>
                                  </div>
                                )}
                                {getArBillingDetails(rec)
                                  .filter((d) => d.group === 'contact')
                                  .map((d) => (
                                    <div
                                      key={d.key}
                                      className={`op-detail-item${d.wide || d.value.length > 24 ? ' op-detail-item--wide' : ''}`}
                                    >
                                      <span className="op-detail-label">
                                        {d.label}:
                                      </span>
                                      <span className="op-detail-value">
                                        {d.value}
                                      </span>
                                    </div>
                                  ))}
                              </div>
                            </td>
                            <td className="op-col-details op-col-payment">
                              <div className="op-details-grid">
                                {config.extraFields
                                  .filter((f) => f.key !== 'counterparty')
                                  .map((f) => {
                                    const val = rec.metadata?.[f.key];
                                    if (
                                      val === undefined ||
                                      val === null ||
                                      val === ''
                                    ) {
                                      return null;
                                    }
                                    const formatted =
                                      f.type === 'number' &&
                                      f.label.includes('PHP')
                                        ? formatPhp(val)
                                        : String(val);
                                    const shortLabel = f.label.replace(
                                      ' (PHP)',
                                      ''
                                    );
                                    return (
                                      <div
                                        key={f.key}
                                        className="op-detail-item"
                                      >
                                        <span className="op-detail-label">
                                          {shortLabel}:
                                        </span>
                                        <span className="op-detail-value">
                                          {formatted}
                                        </span>
                                      </div>
                                    );
                                  })}
                                {getArBillingDetails(rec)
                                  .filter((d) => d.group === 'payment')
                                  .map((d) => (
                                    <div
                                      key={d.key}
                                      className={`op-detail-item${d.value.length > 24 ? ' op-detail-item--wide' : ''}`}
                                    >
                                      <span className="op-detail-label">
                                        {d.label}:
                                      </span>
                                      <span className="op-detail-value">
                                        {d.value}
                                      </span>
                                    </div>
                                  ))}
                              </div>
                              {rowBadges.length > 0 && (
                                <div className="dept-inline-pills">
                                  {rowBadges.map((b) => (
                                    <span
                                      key={b.label}
                                      className="dept-inline-pill"
                                      data-tone={b.tone}
                                    >
                                      {b.label}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          </>
                        ) : (
                          <td className="op-col-details">
                          <div className="op-details-grid">
                            {config.extraFields.map((f) => {
                              const val = rec.metadata?.[f.key];
                              if (
                                val === undefined ||
                                val === null ||
                                val === ''
                              ) {
                                return null;
                              }
                              const formatted =
                                f.type === 'number' && f.label.includes('PHP')
                                  ? formatPhp(val)
                                  : String(val);
                              const shortLabel = f.label
                                .replace(' (PHP)', '')
                                .replace('Customer / Counterparty', 'Customer')
                                .replace('Vendor / Supplier', 'Vendor');
                              const isLongValue =
                                formatted.length > 26 ||
                                shortLabel.length + formatted.length > 36;
                              const formPreviewSummary =
    formPreviewPills.length > 0 ? (
      <div className="dept-inline-pills" aria-live="polite">
        {formPreviewPills.map((pill) => (
          <span
            key={pill.label}
            className="dept-inline-pill"
            data-tone={pill.tone}
          >
            {pill.label}
          </span>
        ))}
      </div>
    ) : null;

  function renderRecordFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="opTitle">{config.titleLabel}</label>
          <input
            ref={titleInputRef}
            id="opTitle"
            type="text"
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opCategory">Category</label>
          <select
            id="opCategory"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {config.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opRef">Reference #</label>
          <input
            id="opRef"
            type="text"
            maxLength={80}
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-${getManilaYear()}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opAmount">
            {config.amountLabel}
            {isAmountComputed ? ' (Auto)' : ''}
          </label>
          <input
            id="opAmount"
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={displayAmountValue}
            readOnly={isAmountComputed}
            onChange={
              isAmountComputed ? undefined : (e) => setAmount(e.target.value)
            }
            placeholder={isAmountComputed ? 'Auto-computed' : '0.00'}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="opStatus">Status</label>
          <select
            id="opStatus"
            value={status}
            onChange={(e) => handleFormStatusChange(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="opDate">Record Date</label>
          <input
            id="opDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`opMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`opMeta-${field.key}`}
                value={meta[field.key] ?? ''}
                onChange={(e) => handleMetaChange(field, e.target.value)}
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`opMeta-${field.key}`}
                type={field.type}
                min={field.type === 'number' ? '0' : undefined}
                max={
                  field.type === 'number' ? '999999999999.99' : undefined
                }
                step={field.type === 'number' ? '0.01' : undefined}
                maxLength={field.type === 'text' ? 180 : undefined}
                value={meta[field.key] ?? ''}
                readOnly={Boolean(field.readOnly)}
                onChange={
                  field.readOnly
                    ? undefined
                    : (e) => handleMetaChange(field, e.target.value)
                }
                placeholder={field.placeholder || ''}
              />
            )}
            {field.hint && (
              <small
                style={{
                  marginTop: 4,
                  display: 'block',
                  fontSize: 11.5,
                  color: 'var(--color-text-muted)',
                }}
              >
                {field.hint}
              </small>
            )}
          </div>
        ))}

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="opNotes">Notes</label>
          <input
            id="opNotes"
            type="text"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks, voucher #, or audit reference..."
          />
        </div>
      </div>
    );
  }

  return (
                                <div
                                  key={f.key}
                                  className={`op-detail-item${isLongValue ? ' op-detail-item--wide' : ''}`}
                                >
                                  <span className="op-detail-label">
                                    {shortLabel}:
                                  </span>
                                  <span className="op-detail-value">
                                    {formatted}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          {rowBadges.length > 0 && (
                            <div className="dept-inline-pills">
                              {rowBadges.map((b) => (
                                <span
                                  key={b.label}
                                  className="dept-inline-pill"
                                  data-tone={b.tone}
                                >
                                  {b.label}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        )}
                        <td className="op-col-amount">
                          {formatPhp(rec.amount)}
                        </td>
                        <td className="op-col-date">{rec.recordDate}</td>
                        <td className="op-col-status">
                          <select
                            className="dept-status-select"
                            data-tone={
                              config.statusTones[rec.status] || 'neutral'
                            }
                            aria-label={`Status for ${rec.title}`}
                            title="Change status"
                            value={rec.status}
                            onChange={(e) =>
                              requestStatusChange(rec, e.target.value)
                            }
                          >
                            {rowStatusOptions.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="op-col-actions">
                          {isDeletingRow ? (
                            <div className="op-actions-group">
                              <button
                                type="button"
                                className="dept-btn dept-btn-danger op-confirm-btn"
                                onClick={() => handleConfirmDelete(rec)}
                                title="Confirm permanent deletion"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                className="dept-btn dept-btn-soft op-confirm-btn"
                                onClick={() => setConfirmDeleteId(null)}
                                title="Cancel deletion (Esc)"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="op-actions-stack">
                              <div className="op-actions-group">
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-soft"
                                  onClick={() => handleStartEdit(rec)}
                                  aria-label={`Edit ${rec.title}`}
                                  title={`Edit ${rec.referenceNo || rec.title}`}
                                >
                                  <Edit3 size={14} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-danger"
                                  onClick={() => setConfirmDeleteId(rec.id)}
                                  aria-label={`Delete ${rec.title}`}
                                  title={`Delete ${rec.referenceNo || rec.title}`}
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              </div>
                              <div className="op-actions-group">
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-soft op-row-export-btn"
                                  onClick={() => {
                                    exportSingleRecordCsv(
                                      divisionTitle,
                                      config,
                                      rec
                                    );
                                    showNotice(
                                      'info',
                                      `Downloaded detailed CSV for ${rec.referenceNo || rec.title}.`
                                    );
                                  }}
                                  aria-label={`Export CSV for ${rec.title}`}
                                  title={`Download detailed CSV for ${rec.referenceNo || rec.title}`}
                                >
                                  CSV
                                </button>
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-soft op-row-export-btn"
                                  onClick={() => {
                                    exportSingleRecordPdf(
                                      divisionTitle,
                                      config,
                                      rec
                                    );
                                    showNotice(
                                      'info',
                                      `Downloaded detailed PDF voucher for ${rec.referenceNo || rec.title}.`
                                    );
                                  }}
                                  aria-label={`Export PDF for ${rec.title}`}
                                  title={`Download detailed PDF voucher for ${rec.referenceNo || rec.title}`}
                                >
                                  PDF
                                </button>
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <DepartmentEditModal
        isOpen={Boolean(editingId)}
        title={`Edit ${config.entityLabel}`}
        referenceNo={editingRecord?.referenceNo || referenceNo || editingId}
        onClose={() => resetForm(true)}
        onSubmit={handleSubmit}
        saving={saving}
        saveLabel="Save Changes"
        savingLabel="Updating..."
        summary={formPreviewSummary}
      >
        {renderRecordFormFields()}
      </DepartmentEditModal>
      <DepartmentEditModal
        isOpen={Boolean(pendingStatusChange)}
        title="Confirm Status Change"
        referenceNo={
          pendingStatusChange?.rec?.referenceNo ||
          pendingStatusChange?.rec?.title ||
          ''
        }
        onClose={() => setPendingStatusChange(null)}
        onSubmit={handleConfirmStatusChange}
        saving={confirmingStatus}
        saveLabel="Confirm Status"
        savingLabel="Updating..."
      >
        {pendingStatusChange && (
          <div className="dept-form-grid">
            <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5 }}>
                Change status of{' '}
                <strong>{pendingStatusChange.rec.title}</strong> from{' '}
                <strong>{pendingStatusChange.rec.status}</strong> to{' '}
                <strong>{pendingStatusChange.nextStatus}</strong>?
              </p>
              {config.settledStatuses?.includes(
                pendingStatusChange.nextStatus
              ) && (
                <p
                  style={{
                    margin: '6px 0 0',
                    fontSize: 12.5,
                    color: 'var(--color-text-muted)',
                  }}
                >
                  This will mark the full{' '}
                  <strong>{formatPhp(pendingStatusChange.rec.amount)}</strong>{' '}
                  as settled and set Balance Due to {formatPhp(0)}.
                </p>
              )}
              {config.settledStatuses &&
                !config.settledStatuses.includes(
                  pendingStatusChange.nextStatus
                ) &&
                pendingStatusChange.nextStatus !== 'Partial Paid' &&
                pendingStatusChange.nextStatus !== 'Void' && (
                  <p
                    style={{
                      margin: '6px 0 0',
                      fontSize: 12.5,
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    This will reset Paid Amount to {formatPhp(0)} and restore
                    Balance Due to{' '}
                    <strong>{formatPhp(pendingStatusChange.rec.amount)}</strong>
                    .
                  </p>
                )}
            </div>

            {config.settledStatuses &&
              pendingStatusChange.nextStatus === 'Partial Paid' && (
                <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
                  <label htmlFor="opPartialPaidInput">
                    Paid Amount (PHP) — Total:{' '}
                    {formatPhp(pendingStatusChange.rec.amount)}
                  </label>
                  <input
                    id="opPartialPaidInput"
                    type="number"
                    min="0.01"
                    max={Math.max(
                      0.01,
                      Number(pendingStatusChange.rec.amount || 0) - 0.01
                    )}
                    step="0.01"
                    value={pendingStatusChange.paidAmountInput}
                    onChange={(e) =>
                      setPendingStatusChange((prev) =>
                        prev
                          ? {
                              ...prev,
                              paidAmountInput: e.target.value,
                              error: '',
                            }
                          : null
                      )
                    }
                    placeholder="Enter partial payment received/paid..."
                    required
                  />
                  {pendingStatusChange.paidAmountInput !== '' &&
                    !Number.isNaN(
                      Number(pendingStatusChange.paidAmountInput)
                    ) && (
                      <small
                        style={{
                          marginTop: 4,
                          display: 'block',
                          color: 'var(--color-text-muted)',
                        }}
                      >
                        New Balance Due:{' '}
                        <strong>
                          {formatPhp(
                            Math.max(
                              0,
                              Number(pendingStatusChange.rec.amount || 0) -
                                Number(pendingStatusChange.paidAmountInput || 0)
                            )
                          )}
                        </strong>
                      </small>
                    )}
                </div>
              )}

            {pendingStatusChange.nextStatus === 'Void' && (
              <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="opVoidReasonInput">
                  Void Reason (Required for Audit Trail)
                </label>
                <input
                  id="opVoidReasonInput"
                  type="text"
                  maxLength={300}
                  value={pendingStatusChange.voidReasonInput}
                  onChange={(e) =>
                    setPendingStatusChange((prev) =>
                      prev
                        ? {
                            ...prev,
                            voidReasonInput: e.target.value,
                            error: '',
                          }
                        : null
                    )
                  }
                  placeholder="e.g. Duplicate invoice entry or client correction..."
                  required
                />
              </div>
            )}

            {pendingStatusChange.error && (
              <div
                className="dept-sync-notice"
                data-tone="danger"
                style={{ gridColumn: '1 / -1', margin: 0 }}
                role="alert"
              >
                <span>{pendingStatusChange.error}</span>
              </div>
            )}
          </div>
        )}
      </DepartmentEditModal>
    </DashboardView>
  );
}
