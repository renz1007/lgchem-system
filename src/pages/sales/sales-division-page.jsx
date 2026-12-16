import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  FileText,
  Lock,
  Plug,
  Plus,
  Printer,
  RefreshCw,
  Save,
  TrendingUp,
  X,
} from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { DepartmentEditModal } from '@/components/departments/department-edit-modal';
import { SALES_DIVISIONS_CONFIG } from '@/config/sales-divisions-config';
import { SALES_PRICELIST_2026 } from '@/config/sales-pricelist';
import {
  createDepartmentRecord,
  exportDepartmentRecordsCsv,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { listProducts } from '@/services/products-service';
import { syncSalesProductsCatalog } from '@/services/sales-catalog-sync';
import {
  formatHandoffNotice,
  handoffApprovedSalesDeal,
} from '@/services/sales-handoff-service';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { exportOfficialQuotationPdf } from '@/utils/sales-quotation-pdf';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/sales-divisions.css';

function formatAmount(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

const STATUS_DEFAULTS = {
  Quoted: { winProbability: '50', dealStage: 'Proposal / Quote' },
  Served: { winProbability: '75', dealStage: 'Proposal / Quote' },
  Approved: { winProbability: '100', dealStage: 'Closed Won' },
  Cancelled: { winProbability: '0', dealStage: 'Closed Lost' },
};

function normalizeSalesStatus(rawStatus, metadata) {
  if (
    rawStatus === 'Cancelled' ||
    rawStatus === 'Declined' ||
    rawStatus === 'Closed Lost' ||
    metadata?.cancelledAt
  ) {
    return 'Cancelled';
  }
  if (rawStatus === 'Closed Won' || rawStatus === 'Approved') return 'Approved';
  if (rawStatus === 'Served') return 'Served';
  return 'Quoted';
}

function incrementRevisionRef(refNo) {
  const base = String(refNo || '').trim();
  if (!base) return 'rev.1';
  const match = base.match(/^(.*?)rev\.(\d+)$/i);
  if (match) {
    const nextNum = Number.parseInt(match[2], 10) + 1;
    return `${match[1]}rev.${nextNum}`;
  }
  return `${base}rev.1`;
}

function generateNextSalesRef(prefix, records = []) {
  const year = new Date().getFullYear();
  const basePrefix = `${prefix}-${year}-`;
  let maxSeq = 0;

  for (const rec of records) {
    const ref = String(rec.referenceNo || '');
    if (!ref.startsWith(basePrefix)) continue;
    const match = ref.slice(basePrefix.length).match(/^(\d+)/);
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  return `${basePrefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

function buildInitialMeta(extraFields, initialStatus = 'Quoted') {
  const initial = {};
  extraFields.forEach((field) => {
    initial[field.key] =
      field.type === 'select' && field.options?.length ? field.options[0] : '';
  });
  const defaults = STATUS_DEFAULTS[initialStatus] || STATUS_DEFAULTS.Quoted;
  initial.winProbability = defaults.winProbability;
  initial.dealStage = defaults.dealStage;
  return initial;
}

export function SalesDivisionPage({ divisionTitle }) {
  const isUnifiedView = divisionTitle === 'Quotations & Sales Orders';
  const config =
    SALES_DIVISIONS_CONFIG[divisionTitle] ||
    SALES_DIVISIONS_CONFIG['Quotations & Sales Orders'];

  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isRevising, setIsRevising] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [servedVia, setServedVia] = useState('');
  const [expandedRecordId, setExpandedRecordId] = useState(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(config.categories[0]);
  const [referenceNo, setReferenceNo] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState(config.statuses[0]);
  const [recordDate, setRecordDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');
  const [attnPerson, setAttnPerson] = useState('');
  const [clientLocation, setClientLocation] = useState('');
  const [clientMobile, setClientMobile] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [lineItems, setLineItems] = useState([]);
  const [discount, setDiscount] = useState('');
  const [selectedItemCategory, setSelectedItemCategory] = useState('all');
  const [selectedItemId, setSelectedItemId] = useState(
    SALES_PRICELIST_2026[0]?.id || ''
  );
  const [itemQty, setItemQty] = useState('1');
  const [adminProducts, setAdminProducts] = useState([]);
  const [meta, setMeta] = useState(() =>
    buildInitialMeta(config.extraFields, config.statuses[0])
  );

  const seededDivisionsRef = useRef(new Set());

  useEffect(() => {
    let active = true;
    listProducts()
      .then((items) => {
        if (!active || !Array.isArray(items)) return;
        setAdminProducts(
          items
            .filter((p) => p && p.status !== 'inactive' && Number(p.price || 0) > 0)
            .map((p) => ({
              id: `CAT-${p.id}`,
              category: p.category || 'Admin Products Catalog',
              name: p.name,
              shortName: `${p.name} (${p.unit || 'pc'})`,
              unitPrice: Number(p.price || 0),
            }))
        );
      })
      .catch(() => {});
    function renderSalesFormContent({ isModal = false } = {}) {
    return (
      <>
        {isPriceLocked && (
          <div className="sales-lock-banner" role="status">
            <span className="sales-lock-banner-text">
              <Lock size={14} aria-hidden="true" />
              Quoted price is locked for standard edits.
            </span>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => {
                setIsRevising(true);
                setReferenceNo((prev) =>
                  incrementRevisionRef(prev || editingRecord?.referenceNo || '')
                );
              }}
            >
              <RefreshCw size={13} aria-hidden="true" /> Revise Quote
            </button>
          </div>
        )}
        {isRevising && (
          <div className="sales-revise-banner" role="status">
            <RefreshCw size={14} aria-hidden="true" />
            <span>
              Revision Mode ({referenceNo}) — items, discount, and pricing are
              unlocked.
            </span>
          </div>
        )}
        <div className="sales-quick-grid">
          <div className="dept-field">
            <label htmlFor="salesTitle">{config.titleLabel}</label>
            <input
              id="salesTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.titlePlaceholder}
              required
            />
          </div>

          <div className="dept-field">
            <label htmlFor="sales-meta-accountName">
              {config.accountLabel || 'Client / Company (TO:)'}
            </label>
            <input
              id="sales-meta-accountName"
              type="text"
              value={meta.accountName ?? ''}
              onChange={(e) =>
                setMeta((prev) => ({
                  ...prev,
                  accountName: e.target.value,
                }))
              }
              placeholder="e.g. Mangelese Construction Corp."
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAttn">Attention (Contact Person)</label>
            <input
              id="salesAttn"
              type="text"
              value={attnPerson}
              onChange={(e) => setAttnPerson(e.target.value)}
              placeholder="e.g. Mr. Saturnino Mangaoang"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesLocation">Client Location</label>
            <input
              id="salesLocation"
              type="text"
              value={clientLocation}
              onChange={(e) => setClientLocation(e.target.value)}
              placeholder="e.g. Talon Singko, Las Piñas City"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesMobile">Mobile No.</label>
            <input
              id="salesMobile"
              type="text"
              value={clientMobile}
              onChange={(e) => setClientMobile(e.target.value)}
              placeholder="e.g. 09998829088"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesEmail">Client Email</label>
            <input
              id="salesEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="e.g. client@company.com"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAmount">{config.amountLabel}</label>
            <input
              id="salesAmount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              disabled={isPriceLocked}
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesStatus">Status</label>
            <select
              id="salesStatus"
              value={status}
              onChange={(e) => handleFormStatusSelect(e.target.value)}
            >
              {config.statuses
                .filter(
                  (st) =>
                    st !== 'Cancelled' ||
                    (editingId &&
                      (editingRecord?.status === 'Approved' ||
                        editingRecord?.status === 'Cancelled'))
                )
                .map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="sales-items-box">
          <div className="dept-field">
            <label htmlFor="salesItemPicker">
              Quote / Order Items (2026 Pricelist &amp; Catalog — auto-computes
              Deal Value)
            </label>
            <div className="sales-items-picker">
              <select
                aria-label="Filter items by category"
                className="sales-category-select"
                value={selectedItemCategory}
                onChange={(e) => handleCategoryFilterChange(e.target.value)}
                disabled={isPriceLocked}
              >
                <option value="all">All Categories</option>
                {groupedCatalog.map(([groupName]) => (
                  <option key={groupName} value={groupName}>
                    {groupName}
                  </option>
                ))}
              </select>
              <select
                id="salesItemPicker"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                disabled={isPriceLocked}
              >
                {filteredGroupedCatalog.map(([groupName, groupItems]) => (
                  <optgroup key={groupName} label={groupName}>
                    {groupItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.shortName || item.name} —{' '}
                        {formatAmount(item.unitPrice)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label="Item quantity"
                type="number"
                min="1"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                disabled={isPriceLocked}
              />
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleAddLineItem}
                disabled={isPriceLocked}
              >
                <Plus size={14} aria-hidden="true" /> Add Item
              </button>
            </div>
          </div>

          {lineItems.length > 0 && (
            <div className="sales-items-list">
              {lineItems.map((item) => (
                <div key={item.id} className="sales-item-row">
                  <span>
                    <strong>{item.qty}×</strong> {item.name} @{' '}
                    {formatAmount(item.unitPrice)} ={' '}
                    <strong>{formatAmount(item.lineTotal)}</strong>
                  </span>
                  {!isPriceLocked && (
                    <button
                      type="button"
                      className="sales-item-remove"
                      onClick={() => handleRemoveLineItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="sales-discount-bar">
            <span>
              {lineItems.length > 0
                ? `Items Subtotal: ${formatAmount(itemsSubtotal)}`
                : 'Optional: set an upfront discount before quoting'}
            </span>
            <label className="sales-discount-input">
              <span>Discount (₱):</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={discount}
                onChange={(e) => handleDiscountChange(e.target.value)}
                disabled={isPriceLocked}
              />
            </label>
          </div>
        </div>

        {showAdvanced && (
          <div className="sales-advanced-panel">
            <div className="dept-form-grid">
              <div className="dept-field">
                <label htmlFor="salesCategory">Category</label>
                <select
                  id="salesCategory"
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
                <label htmlFor="salesRef">Reference #</label>
                <input
                  id="salesRef"
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder={`Auto (${config.referencePrefix}-...)`}
                />
              </div>

              <div className="dept-field">
                <label htmlFor="salesDate">Record Date</label>
                <input
                  id="salesDate"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>

              {config.extraFields
                .filter(
                  (field) =>
                    field.key !== 'accountName' &&
                    field.key !== 'dealStage' &&
                    field.key !== 'winProbability' &&
                    field.key !== 'channel' &&
                    field.key !== 'expectedCloseDate'
                )
                .map((field) => (
                  <div key={field.key} className="dept-field">
                    <label htmlFor={`sales-meta-${field.key}`}>
                      {field.label}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        id={`sales-meta-${field.key}`}
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`sales-meta-${field.key}`}
                        type={field.type || 'text'}
                        step={field.type === 'number' ? '1' : undefined}
                        min={
                          field.key === 'winProbability' ? '0' : undefined
                        }
                        max={
                          field.key === 'winProbability' ? '100' : undefined
                        }
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder || ''}
                      />
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="dept-form-actions">
          {showAdvanced && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional deal notes, next steps, or client requirements..."
            />
          )}
          {!isModal && (
            <button
              type="submit"
              className="dept-btn dept-btn-primary"
              disabled={saving}
            >
              <Plus size={15} aria-hidden="true" /> Add {config.entityLabel}
            </button>
          )}
          <button
            type="button"
            className="dept-btn dept-btn-soft"
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            {showAdvanced ? (
              <>
                <ChevronUp size={15} aria-hidden="true" /> Less Details
              </>
            ) : (
              <>
                <ChevronDown size={15} aria-hidden="true" /> More Details
              </>
            )}
          </button>
          {!isModal && (
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={resetForm}
            >
              <X size={15} aria-hidden="true" /> Cancel
            </button>
          )}
        </div>
      </>
    );
  }

  return () => {
      active = false;
    };
  }, []);

  const catalogOptions = useMemo(
    () => [...SALES_PRICELIST_2026, ...adminProducts],
    [adminProducts]
  );

  const groupedCatalog = useMemo(() => {
    const groups = new Map();
    for (const item of catalogOptions) {
      if (!groups.has(item.category)) groups.set(item.category, []);
      groups.get(item.category).push(item);
    }
    return Array.from(groups.entries());
  }, [catalogOptions]);

  const filteredGroupedCatalog = useMemo(() => {
    if (selectedItemCategory === 'all') return groupedCatalog;
    return groupedCatalog.filter(
      ([groupName]) => groupName === selectedItemCategory
    );
  }, [groupedCatalog, selectedItemCategory]);

  function handleCategoryFilterChange(nextCategory) {
    setSelectedItemCategory(nextCategory);
    if (nextCategory === 'all') {
      if (!selectedItemId && catalogOptions[0]?.id) {
        setSelectedItemId(catalogOptions[0].id);
      }
      return;
    }
    const firstInCategory = catalogOptions.find(
      (item) => item.category === nextCategory
    );
    if (firstInCategory) {
      setSelectedItemId(firstInCategory.id);
    }
  }

  useEffect(() => {
    setEditingId(null);
    setIsFormOpen(false);
    setShowAdvanced(false);
    setIsRevising(false);
    setSyncNotice(null);
    setSearch('');
    setStatusFilter('all');
    setDateFrom('');
    setDateTo('');
    setTitle('');
    setCategory(config.categories[0]);
    setReferenceNo('');
    setAmount('');
    setStatus(config.statuses[0]);
    setRecordDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setAttnPerson('');
    setClientLocation('');
    setClientMobile('');
    setClientEmail('');
    setLineItems([]);
    setDiscount('');
    setItemQty('1');
    setMeta(buildInitialMeta(config.extraFields, config.statuses[0]));
  }, [divisionTitle, config]);

  useEffect(() => {
    let active = true;
    (isUnifiedView
      ? listDepartmentRecords('sales')
      : listDepartmentRecords('sales', divisionTitle)
    )
      .then(async (data) => {
        if (!active) return;
        const list = (Array.isArray(data) ? data : []).map((rec) => ({
          ...rec,
          status: normalizeSalesStatus(rec.status, rec.metadata),
        }));
        if (
          list.length === 0 &&
          !isApiConfigured() &&
          config.seedRecords?.length &&
          !seededDivisionsRef.current.has(divisionTitle)
        ) {
          seededDivisionsRef.current.add(divisionTitle);
          const today = new Date().toISOString().slice(0, 10);
          const created = [];
          for (const seed of config.seedRecords) {
            const entry = await createDepartmentRecord('sales', {
              ...seed,
              division: divisionTitle,
              recordDate: seed.recordDate || today,
            });
            created.push(entry);
          }
          if (active) setRecords(created);
          return;
        }
        setRecords(list);
      })
      .catch(() => {
        if (active) setRecords([]);
      });

    function renderSalesFormContent({ isModal = false } = {}) {
    return (
      <>
        {isPriceLocked && (
          <div className="sales-lock-banner" role="status">
            <span className="sales-lock-banner-text">
              <Lock size={14} aria-hidden="true" />
              Quoted price is locked for standard edits.
            </span>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => {
                setIsRevising(true);
                setReferenceNo((prev) =>
                  incrementRevisionRef(prev || editingRecord?.referenceNo || '')
                );
              }}
            >
              <RefreshCw size={13} aria-hidden="true" /> Revise Quote
            </button>
          </div>
        )}
        {isRevising && (
          <div className="sales-revise-banner" role="status">
            <RefreshCw size={14} aria-hidden="true" />
            <span>
              Revision Mode ({referenceNo}) — items, discount, and pricing are
              unlocked.
            </span>
          </div>
        )}
        <div className="sales-quick-grid">
          <div className="dept-field">
            <label htmlFor="salesTitle">{config.titleLabel}</label>
            <input
              id="salesTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.titlePlaceholder}
              required
            />
          </div>

          <div className="dept-field">
            <label htmlFor="sales-meta-accountName">
              {config.accountLabel || 'Client / Company (TO:)'}
            </label>
            <input
              id="sales-meta-accountName"
              type="text"
              value={meta.accountName ?? ''}
              onChange={(e) =>
                setMeta((prev) => ({
                  ...prev,
                  accountName: e.target.value,
                }))
              }
              placeholder="e.g. Mangelese Construction Corp."
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAttn">Attention (Contact Person)</label>
            <input
              id="salesAttn"
              type="text"
              value={attnPerson}
              onChange={(e) => setAttnPerson(e.target.value)}
              placeholder="e.g. Mr. Saturnino Mangaoang"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesLocation">Client Location</label>
            <input
              id="salesLocation"
              type="text"
              value={clientLocation}
              onChange={(e) => setClientLocation(e.target.value)}
              placeholder="e.g. Talon Singko, Las Piñas City"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesMobile">Mobile No.</label>
            <input
              id="salesMobile"
              type="text"
              value={clientMobile}
              onChange={(e) => setClientMobile(e.target.value)}
              placeholder="e.g. 09998829088"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesEmail">Client Email</label>
            <input
              id="salesEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="e.g. client@company.com"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAmount">{config.amountLabel}</label>
            <input
              id="salesAmount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              disabled={isPriceLocked}
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesStatus">Status</label>
            <select
              id="salesStatus"
              value={status}
              onChange={(e) => handleFormStatusSelect(e.target.value)}
            >
              {config.statuses
                .filter(
                  (st) =>
                    st !== 'Cancelled' ||
                    (editingId &&
                      (editingRecord?.status === 'Approved' ||
                        editingRecord?.status === 'Cancelled'))
                )
                .map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="sales-items-box">
          <div className="dept-field">
            <label htmlFor="salesItemPicker">
              Quote / Order Items (2026 Pricelist &amp; Catalog — auto-computes
              Deal Value)
            </label>
            <div className="sales-items-picker">
              <select
                aria-label="Filter items by category"
                className="sales-category-select"
                value={selectedItemCategory}
                onChange={(e) => handleCategoryFilterChange(e.target.value)}
                disabled={isPriceLocked}
              >
                <option value="all">All Categories</option>
                {groupedCatalog.map(([groupName]) => (
                  <option key={groupName} value={groupName}>
                    {groupName}
                  </option>
                ))}
              </select>
              <select
                id="salesItemPicker"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                disabled={isPriceLocked}
              >
                {filteredGroupedCatalog.map(([groupName, groupItems]) => (
                  <optgroup key={groupName} label={groupName}>
                    {groupItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.shortName || item.name} —{' '}
                        {formatAmount(item.unitPrice)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label="Item quantity"
                type="number"
                min="1"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                disabled={isPriceLocked}
              />
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleAddLineItem}
                disabled={isPriceLocked}
              >
                <Plus size={14} aria-hidden="true" /> Add Item
              </button>
            </div>
          </div>

          {lineItems.length > 0 && (
            <div className="sales-items-list">
              {lineItems.map((item) => (
                <div key={item.id} className="sales-item-row">
                  <span>
                    <strong>{item.qty}×</strong> {item.name} @{' '}
                    {formatAmount(item.unitPrice)} ={' '}
                    <strong>{formatAmount(item.lineTotal)}</strong>
                  </span>
                  {!isPriceLocked && (
                    <button
                      type="button"
                      className="sales-item-remove"
                      onClick={() => handleRemoveLineItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="sales-discount-bar">
            <span>
              {lineItems.length > 0
                ? `Items Subtotal: ${formatAmount(itemsSubtotal)}`
                : 'Optional: set an upfront discount before quoting'}
            </span>
            <label className="sales-discount-input">
              <span>Discount (₱):</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={discount}
                onChange={(e) => handleDiscountChange(e.target.value)}
                disabled={isPriceLocked}
              />
            </label>
          </div>
        </div>

        {showAdvanced && (
          <div className="sales-advanced-panel">
            <div className="dept-form-grid">
              <div className="dept-field">
                <label htmlFor="salesCategory">Category</label>
                <select
                  id="salesCategory"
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
                <label htmlFor="salesRef">Reference #</label>
                <input
                  id="salesRef"
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder={`Auto (${config.referencePrefix}-...)`}
                />
              </div>

              <div className="dept-field">
                <label htmlFor="salesDate">Record Date</label>
                <input
                  id="salesDate"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>

              {config.extraFields
                .filter(
                  (field) =>
                    field.key !== 'accountName' &&
                    field.key !== 'dealStage' &&
                    field.key !== 'winProbability' &&
                    field.key !== 'channel' &&
                    field.key !== 'expectedCloseDate'
                )
                .map((field) => (
                  <div key={field.key} className="dept-field">
                    <label htmlFor={`sales-meta-${field.key}`}>
                      {field.label}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        id={`sales-meta-${field.key}`}
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`sales-meta-${field.key}`}
                        type={field.type || 'text'}
                        step={field.type === 'number' ? '1' : undefined}
                        min={
                          field.key === 'winProbability' ? '0' : undefined
                        }
                        max={
                          field.key === 'winProbability' ? '100' : undefined
                        }
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder || ''}
                      />
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="dept-form-actions">
          {showAdvanced && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional deal notes, next steps, or client requirements..."
            />
          )}
          {!isModal && (
            <button
              type="submit"
              className="dept-btn dept-btn-primary"
              disabled={saving}
            >
              <Plus size={15} aria-hidden="true" /> Add {config.entityLabel}
            </button>
          )}
          <button
            type="button"
            className="dept-btn dept-btn-soft"
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            {showAdvanced ? (
              <>
                <ChevronUp size={15} aria-hidden="true" /> Less Details
              </>
            ) : (
              <>
                <ChevronDown size={15} aria-hidden="true" /> More Details
              </>
            )}
          </button>
          {!isModal && (
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={resetForm}
            >
              <X size={15} aria-hidden="true" /> Cancel
            </button>
          )}
        </div>
      </>
    );
  }

  return () => {
      active = false;
    };
  }, [divisionTitle, config]);

  const kpis = useMemo(() => config.computeKpis(records), [config, records]);

  const editingRecord = useMemo(
    () => (editingId ? records.find((r) => r.id === editingId) : null),
    [editingId, records]
  );

  const isPriceLocked = Boolean(
    !isRevising &&
      editingRecord &&
      (editingRecord.metadata?.quoteLocked ||
        ['Quoted', 'Approved'].includes(editingRecord.status))
  );

  const statusCounts = useMemo(() => {
    const counts = {
      all: records.length,
      Quoted: 0,
      Served: 0,
      Approved: 0,
      Cancelled: 0,
    };
    for (const rec of records) {
      if (counts[rec.status] !== undefined) counts[rec.status] += 1;
    }
    return counts;
  }, [records]);

  const itemsSubtotal = useMemo(
    () => lineItems.reduce((sum, row) => sum + Number(row.lineTotal || 0), 0),
    [lineItems]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      const metaValues = rec.metadata
        ? Object.values(rec.metadata).join(' ').toLowerCase()
        : '';
      const matchesSearch =
        !q ||
        rec.title.toLowerCase().includes(q) ||
        (rec.referenceNo || '').toLowerCase().includes(q) ||
        (rec.category || '').toLowerCase().includes(q) ||
        (rec.notes || '').toLowerCase().includes(q) ||
        metaValues.includes(q);
      const matchesStatus =
        statusFilter === 'all' || rec.status === statusFilter;
      const recDate = String(rec.recordDate || '').slice(0, 10);
      const matchesDateFrom = !dateFrom || (recDate && recDate >= dateFrom);
      const matchesDateTo = !dateTo || (recDate && recDate <= dateTo);
      return matchesSearch && matchesStatus && matchesDateFrom && matchesDateTo;
    });
  }, [records, search, statusFilter, dateFrom, dateTo]);

  function resetForm() {
    setEditingId(null);
    setIsFormOpen(false);
    setShowAdvanced(false);
    setIsRevising(false);
    setIsRevising(false);
    setTitle('');
    setCategory(config.categories[0]);
    setReferenceNo('');
    setAmount('');
    setStatus(config.statuses[0]);
    setRecordDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setAttnPerson('');
    setClientLocation('');
    setClientMobile('');
    setClientEmail('');
    setLineItems([]);
    setDiscount('');
    setItemQty('1');
    setMeta(buildInitialMeta(config.extraFields, config.statuses[0]));
  }

  function applySubtotalWithDiscount(nextItems, nextDiscountValue) {
    const subtotal = nextItems.reduce(
      (sum, row) => sum + Number(row.lineTotal || 0),
      0
    );
    const disc = Math.max(0, Number(nextDiscountValue || 0));
    if (nextItems.length > 0) {
      setAmount(String(Math.max(0, Number((subtotal - disc).toFixed(2)))));
    } else if (nextItems.length === 0 && !editingId) {
      setAmount('');
    }
  }

  function handleAddLineItem() {
    if (isPriceLocked) return;
    const picked = catalogOptions.find((item) => item.id === selectedItemId);
    if (!picked) return;
    const qty = Math.max(1, Math.floor(Number(itemQty || 1)));

    setLineItems((prev) => {
      const existing = prev.find((row) => row.id === picked.id);
      const next = existing
        ? prev.map((row) =>
            row.id === picked.id
              ? {
                  ...row,
                  qty: row.qty + qty,
                  lineTotal: Number(((row.qty + qty) * row.unitPrice).toFixed(2)),
                }
              : row
          )
        : [
            ...prev,
            {
              id: picked.id,
              name: picked.shortName || picked.name,
              qty,
              unitPrice: picked.unitPrice,
              lineTotal: Number((qty * picked.unitPrice).toFixed(2)),
            },
          ];
      applySubtotalWithDiscount(next, discount);
      return next;
    });
    setItemQty('1');
  }

  function handleRemoveLineItem(itemId) {
    if (isPriceLocked) return;
    setLineItems((prev) => {
      const next = prev.filter((row) => row.id !== itemId);
      applySubtotalWithDiscount(next, discount);
      return next;
    });
  }

  function handleDiscountChange(nextValue) {
    if (isPriceLocked) return;
    setDiscount(nextValue);
    if (lineItems.length > 0) {
      applySubtotalWithDiscount(lineItems, nextValue);
    }
  }

  function handleFormStatusSelect(nextStatus) {
    setStatus(nextStatus);
    const defaults = STATUS_DEFAULTS[nextStatus];
    if (defaults) {
      setMeta((prev) => ({
        ...prev,
        winProbability: defaults.winProbability,
        dealStage: defaults.dealStage,
      }));
    }
  }

  function handleStartEdit(rec) {
    setEditingId(rec.id);
    setIsRevising(false);
    setIsFormOpen(true);
    setTitle(rec.title || '');
    setCategory(rec.category || config.categories[0]);
    setReferenceNo(rec.referenceNo || '');
    setAmount(rec.amount !== undefined ? String(rec.amount) : '');
    setStatus(rec.status || config.statuses[0]);
    setRecordDate(rec.recordDate || new Date().toISOString().slice(0, 10));
    setNotes(rec.notes || '');
    setAttnPerson(rec.metadata?.attnPerson || '');
    setClientLocation(rec.metadata?.clientLocation || '');
    setClientMobile(rec.metadata?.clientMobile || '');
    setClientEmail(rec.metadata?.clientEmail || '');
    setLineItems(Array.isArray(rec.metadata?.lineItems) ? rec.metadata.lineItems : []);
    setDiscount(
      rec.metadata?.discount ? String(rec.metadata.discount) : ''
    );
    const nextMeta = buildInitialMeta(config.extraFields);
    if (rec.metadata) {
      config.extraFields.forEach((f) => {
        if (rec.metadata[f.key] !== undefined && rec.metadata[f.key] !== null) {
          nextMeta[f.key] = String(rec.metadata[f.key]);
        }
      });
    }
    setMeta(nextMeta);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const normalizedMeta = {};
      config.extraFields.forEach((f) => {
        const raw = meta[f.key];
        normalizedMeta[f.key] =
          f.type === 'number' && raw !== '' ? Number(raw) : raw || '';
      });
      if (lineItems.length > 0) {
        normalizedMeta.lineItems = lineItems;
      }
      if (attnPerson.trim()) normalizedMeta.attnPerson = attnPerson.trim();
      if (clientLocation.trim()) {
        normalizedMeta.clientLocation = clientLocation.trim();
      }
      if (clientMobile.trim()) normalizedMeta.clientMobile = clientMobile.trim();
      if (clientEmail.trim()) normalizedMeta.clientEmail = clientEmail.trim();
      const disc = Math.max(0, Number(discount || 0));
      if (disc > 0) {
        normalizedMeta.discount = disc;
      }
      normalizedMeta.quoteLocked =
        isPriceLocked || ['Quoted', 'Served', 'Approved'].includes(status);

      const finalAmount = isPriceLocked
        ? Number(editingRecord?.amount ?? amount ?? 0)
        : Number(amount || 0);

      const payload = {
        division: divisionTitle,
        title: title.trim(),
        category,
        referenceNo:
          referenceNo.trim() ||
          generateNextSalesRef(config.referencePrefix, records),
        amount: finalAmount,
        status,
        recordDate,
        notes: notes.trim(),
        metadata: normalizedMeta,
      };

      if (editingId) {
        const updated = await updateDepartmentRecord(
          'sales',
          editingId,
          payload
        );
        if (updated) {
          setRecords((prev) =>
            prev.map((item) => (item.id === editingId ? updated : item))
          );
          if (normalizeSalesStatus(updated.status, updated.metadata) === 'Approved') {
            const handoff = await handoffApprovedSalesDeal({
              ...updated,
              status: 'Approved',
            });
            const msg = formatHandoffNotice(updated.referenceNo, handoff);
            if (msg) setSyncNotice({ tone: 'success', message: msg });
          }
        }
      } else {
        const created = await createDepartmentRecord('sales', payload);
        setRecords((prev) => [created, ...prev]);
        if (normalizeSalesStatus(created.status, created.metadata) === 'Approved') {
          const handoff = await handoffApprovedSalesDeal({
            ...created,
            status: 'Approved',
          });
          const msg = formatHandoffNotice(created.referenceNo, handoff);
          if (msg) setSyncNotice({ tone: 'success', message: msg });
        }
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function applyStatusChange(id, nextStatus, detail = '') {
    const existing = records.find((item) => item.id === id);
    const defaults = STATUS_DEFAULTS[nextStatus];
    const nextMeta = existing?.metadata ? { ...existing.metadata } : {};
    if (defaults) {
      nextMeta.winProbability = Number(defaults.winProbability);
      nextMeta.dealStage = defaults.dealStage;
    }

    const updatePayload = {
      status: nextStatus,
      metadata: nextMeta,
    };

    if (nextStatus === 'Served') {
      const today = new Date().toISOString().slice(0, 10);
      const channelUsed = detail === 'Email' ? 'Email' : 'Viber';
      nextMeta.servedVia = channelUsed;
      nextMeta.servedAt = today;
    } else if (nextStatus === 'Cancelled') {
      const today = new Date().toISOString().slice(0, 10);
      const cleanReason =
        String(detail || '').trim() || 'Client requested cancellation';
      nextMeta.cancelledAt = today;
      nextMeta.cancelReason = cleanReason;
      const existingNotes = String(existing?.notes || '').trim();
      const cancelNote = `Cancelled (${today}): ${cleanReason}`;
      updatePayload.notes = existingNotes
        ? `${existingNotes} | ${cancelNote}`
        : cancelNote;
    }

    const updated = await updateDepartmentRecord('sales', id, updatePayload);
    if (updated) {
      const normalizedRecord = {
        ...updated,
        status: normalizeSalesStatus(updated.status, updated.metadata),
      };
      setRecords((prev) =>
        prev.map((item) => (item.id === id ? normalizedRecord : item))
      );
      if (normalizedRecord.status === 'Served') {
        setSyncNotice({
          tone: 'info',
          message: `${normalizedRecord.referenceNo || normalizedRecord.title} marked as Served via ${normalizedRecord.metadata?.servedVia || 'Viber'}.`,
        });
      } else if (normalizedRecord.status === 'Approved') {
        const handoff = await handoffApprovedSalesDeal(normalizedRecord);
        const msg = formatHandoffNotice(normalizedRecord.referenceNo, handoff);
        if (msg) setSyncNotice({ tone: 'success', message: msg });
      } else if (normalizedRecord.status === 'Cancelled') {
        setSyncNotice({
          tone: 'warning',
          message: `${normalizedRecord.referenceNo || normalizedRecord.title} was marked Cancelled and excluded from active pipeline/revenue totals.`,
        });
      }
    }
  }

  function handleStatusSelectChange(record, nextStatus) {
    if (nextStatus === record.status) return;
    if (record.status === 'Cancelled') return;
    if (record.status === 'Quoted' && nextStatus === 'Cancelled') return;
    if (
      nextStatus === 'Served' ||
      nextStatus === 'Approved' ||
      nextStatus === 'Cancelled'
    ) {
      setCancelReason('');
      setServedVia('');
      setPendingStatusChange({ record, nextStatus });
      return;
    }
    applyStatusChange(record.id, nextStatus);
  }

  async function handleConfirmStatusChange() {
    if (!pendingStatusChange) return;
    const { record, nextStatus } = pendingStatusChange;
    if (nextStatus === 'Cancelled' && !cancelReason.trim()) return;
    if (nextStatus === 'Served' && !servedVia) return;
    const detailToSave =
      nextStatus === 'Cancelled'
        ? cancelReason.trim()
        : nextStatus === 'Served'
          ? servedVia
          : '';
    setPendingStatusChange(null);
    setCancelReason('');
    setServedVia('');
    await applyStatusChange(record.id, nextStatus, detailToSave);
  }

  async function handleSyncCatalog() {
    const confirmed = window.confirm(
      'Admin Products are already available automatically in the New Quotation line-item picker.\n\nImport up to 6 sample placeholder quotes into this division for demo/testing?'
    );
    if (!confirmed) return;

    setSyncing(true);
    setSyncNotice(null);
    try {
      const result = await syncSalesProductsCatalog(divisionTitle, records);
      if (result.createdRecords.length > 0) {
        setRecords((prev) => [...result.createdRecords, ...prev]);
      }
      setSyncNotice({ tone: result.tone, message: result.message });
    } catch {
      setSyncNotice({
        tone: 'danger',
        message: 'Could not import sample catalog quotes. Please try again.',
      });
    } finally {
      setSyncing(false);
    }
  }

  function handleExportSinglePdf(rec, withStamp = false) {
    let preparedByName = '';
    try {
      const currentUser = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null'
      );
      preparedByName =
        currentUser?.fullName || currentUser?.name || currentUser?.username || '';
    } catch {
      preparedByName = '';
    }
    exportOfficialQuotationPdf(rec, preparedByName, { withStamp });
  }

  function handleExportPdf() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    doc.setFontSize(16);
    doc.setTextColor(143, 7, 31);
    doc.text(`LGChem Sales — ${config.title}`, 14, 16);

    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      `${config.subtitle}  |  Generated: ${new Date().toLocaleString('en-PH')}`,
      14,
      22
    );

    const kpiLine = kpis.map((k) => `${k.label}: ${k.value}`).join('   |   ');
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.text(kpiLine, 14, 29);

    const rows = filtered.map((rec) => {
      const details = config.extraFields
        .map((f) => {
          const val = rec.metadata?.[f.key];
          if (val === undefined || val === null || val === '') return null;
          return `${f.label}: ${val}`;
        })
        .filter(Boolean)
        .join('; ');
      return [
        rec.referenceNo || '—',
        rec.title,
        rec.category,
        details || '—',
        formatAmount(rec.amount),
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
          'Pipeline Details',
          config.amountLabel,
          'Date',
          'Stage / Status',
        ],
      ],
      body:
        rows.length > 0
          ? rows
          : [['—', `No ${config.entityLabel.toLowerCase()}s found`, '', '', '', '', '']],
      headStyles: { fillColor: [210, 10, 46] },
      styles: { fontSize: 8.5, cellPadding: 2.5 },
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    doc.save(`lgchem-sales-${config.slug}-${dateStamp}.pdf`);
  }

  function renderSalesFormContent({ isModal = false } = {}) {
    return (
      <>
        {isPriceLocked && (
          <div className="sales-lock-banner" role="status">
            <span className="sales-lock-banner-text">
              <Lock size={14} aria-hidden="true" />
              Quoted price is locked for standard edits.
            </span>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => {
                setIsRevising(true);
                setReferenceNo((prev) =>
                  incrementRevisionRef(prev || editingRecord?.referenceNo || '')
                );
              }}
            >
              <RefreshCw size={13} aria-hidden="true" /> Revise Quote
            </button>
          </div>
        )}
        {isRevising && (
          <div className="sales-revise-banner" role="status">
            <RefreshCw size={14} aria-hidden="true" />
            <span>
              Revision Mode ({referenceNo}) — items, discount, and pricing are
              unlocked.
            </span>
          </div>
        )}
        <div className="sales-quick-grid">
          <div className="dept-field">
            <label htmlFor="salesTitle">{config.titleLabel}</label>
            <input
              id="salesTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.titlePlaceholder}
              required
            />
          </div>

          <div className="dept-field">
            <label htmlFor="sales-meta-accountName">
              {config.accountLabel || 'Client / Company (TO:)'}
            </label>
            <input
              id="sales-meta-accountName"
              type="text"
              value={meta.accountName ?? ''}
              onChange={(e) =>
                setMeta((prev) => ({
                  ...prev,
                  accountName: e.target.value,
                }))
              }
              placeholder="e.g. Mangelese Construction Corp."
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAttn">Attention (Contact Person)</label>
            <input
              id="salesAttn"
              type="text"
              value={attnPerson}
              onChange={(e) => setAttnPerson(e.target.value)}
              placeholder="e.g. Mr. Saturnino Mangaoang"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesLocation">Client Location</label>
            <input
              id="salesLocation"
              type="text"
              value={clientLocation}
              onChange={(e) => setClientLocation(e.target.value)}
              placeholder="e.g. Talon Singko, Las Piñas City"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesMobile">Mobile No.</label>
            <input
              id="salesMobile"
              type="text"
              value={clientMobile}
              onChange={(e) => setClientMobile(e.target.value)}
              placeholder="e.g. 09998829088"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesEmail">Client Email</label>
            <input
              id="salesEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="e.g. client@company.com"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAmount">{config.amountLabel}</label>
            <input
              id="salesAmount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              disabled={isPriceLocked}
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesStatus">Status</label>
            <select
              id="salesStatus"
              value={status}
              onChange={(e) => handleFormStatusSelect(e.target.value)}
            >
              {config.statuses
                .filter(
                  (st) =>
                    st !== 'Cancelled' ||
                    (editingId &&
                      (editingRecord?.status === 'Approved' ||
                        editingRecord?.status === 'Cancelled'))
                )
                .map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="sales-items-box">
          <div className="dept-field">
            <label htmlFor="salesItemPicker">
              Quote / Order Items (2026 Pricelist &amp; Catalog — auto-computes
              Deal Value)
            </label>
            <div className="sales-items-picker">
              <select
                aria-label="Filter items by category"
                className="sales-category-select"
                value={selectedItemCategory}
                onChange={(e) => handleCategoryFilterChange(e.target.value)}
                disabled={isPriceLocked}
              >
                <option value="all">All Categories</option>
                {groupedCatalog.map(([groupName]) => (
                  <option key={groupName} value={groupName}>
                    {groupName}
                  </option>
                ))}
              </select>
              <select
                id="salesItemPicker"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                disabled={isPriceLocked}
              >
                {filteredGroupedCatalog.map(([groupName, groupItems]) => (
                  <optgroup key={groupName} label={groupName}>
                    {groupItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.shortName || item.name} —{' '}
                        {formatAmount(item.unitPrice)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label="Item quantity"
                type="number"
                min="1"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                disabled={isPriceLocked}
              />
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleAddLineItem}
                disabled={isPriceLocked}
              >
                <Plus size={14} aria-hidden="true" /> Add Item
              </button>
            </div>
          </div>

          {lineItems.length > 0 && (
            <div className="sales-items-list">
              {lineItems.map((item) => (
                <div key={item.id} className="sales-item-row">
                  <span>
                    <strong>{item.qty}×</strong> {item.name} @{' '}
                    {formatAmount(item.unitPrice)} ={' '}
                    <strong>{formatAmount(item.lineTotal)}</strong>
                  </span>
                  {!isPriceLocked && (
                    <button
                      type="button"
                      className="sales-item-remove"
                      onClick={() => handleRemoveLineItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="sales-discount-bar">
            <span>
              {lineItems.length > 0
                ? `Items Subtotal: ${formatAmount(itemsSubtotal)}`
                : 'Optional: set an upfront discount before quoting'}
            </span>
            <label className="sales-discount-input">
              <span>Discount (₱):</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={discount}
                onChange={(e) => handleDiscountChange(e.target.value)}
                disabled={isPriceLocked}
              />
            </label>
          </div>
        </div>

        {showAdvanced && (
          <div className="sales-advanced-panel">
            <div className="dept-form-grid">
              <div className="dept-field">
                <label htmlFor="salesCategory">Category</label>
                <select
                  id="salesCategory"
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
                <label htmlFor="salesRef">Reference #</label>
                <input
                  id="salesRef"
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder={`Auto (${config.referencePrefix}-...)`}
                />
              </div>

              <div className="dept-field">
                <label htmlFor="salesDate">Record Date</label>
                <input
                  id="salesDate"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>

              {config.extraFields
                .filter(
                  (field) =>
                    field.key !== 'accountName' &&
                    field.key !== 'dealStage' &&
                    field.key !== 'winProbability' &&
                    field.key !== 'channel' &&
                    field.key !== 'expectedCloseDate'
                )
                .map((field) => (
                  <div key={field.key} className="dept-field">
                    <label htmlFor={`sales-meta-${field.key}`}>
                      {field.label}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        id={`sales-meta-${field.key}`}
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`sales-meta-${field.key}`}
                        type={field.type || 'text'}
                        step={field.type === 'number' ? '1' : undefined}
                        min={
                          field.key === 'winProbability' ? '0' : undefined
                        }
                        max={
                          field.key === 'winProbability' ? '100' : undefined
                        }
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder || ''}
                      />
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="dept-form-actions">
          {showAdvanced && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional deal notes, next steps, or client requirements..."
            />
          )}
          {!isModal && (
            <button
              type="submit"
              className="dept-btn dept-btn-primary"
              disabled={saving}
            >
              <Plus size={15} aria-hidden="true" /> Add {config.entityLabel}
            </button>
          )}
          <button
            type="button"
            className="dept-btn dept-btn-soft"
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            {showAdvanced ? (
              <>
                <ChevronUp size={15} aria-hidden="true" /> Less Details
              </>
            ) : (
              <>
                <ChevronDown size={15} aria-hidden="true" /> More Details
              </>
            )}
          </button>
          {!isModal && (
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={resetForm}
            >
              <X size={15} aria-hidden="true" /> Cancel
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <DashboardView
      portalSubtitle={`Sales Portal — ${config.title}`}
      canManageAnnouncements={false}
      showAnnouncements={false}
    >
      <div className="dept-module sales-division-scope">
        <section className="dept-card" aria-label={`${config.title} Overview`}>
          <div className="dept-header">
            <h3>
              <TrendingUp size={18} aria-hidden="true" /> {config.title}
            </h3>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="dept-btn dept-btn-primary"
                onClick={() => {
                  if (isFormOpen && !editingId) {
                    resetForm();
                  } else {
                    setEditingId(null);
                    setIsFormOpen(true);
                  }
                }}
              >
                {isFormOpen && !editingId ? (
                  <>
                    <X size={14} aria-hidden="true" /> Close Form
                  </>
                ) : (
                  <>
                    <Plus size={14} aria-hidden="true" /> New {config.entityLabel}
                  </>
                )}
              </button>
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleSyncCatalog}
                disabled={syncing}
                title="Optional demo helper: creates up to 6 sample quotes from Admin Products. Active Admin Products are already available in the Quotation line-item picker."
              >
                <RefreshCw size={14} aria-hidden="true" />
                {syncing ? 'Importing...' : 'Import Sample Catalog Quotes'}
              </button>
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
          </div>

          {syncNotice && (
            <div
              className="dept-sync-notice"
              data-tone={syncNotice.tone}
              role="status"
              aria-live="polite"
            >
              <span>{syncNotice.message}</span>
              <button
                type="button"
                className="dept-sync-dismiss"
                onClick={() => setSyncNotice(null)}
                aria-label="Dismiss sync notice"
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

          {isFormOpen && !editingId && (
            <form className="sales-form-drawer" onSubmit={handleSubmit}>
              {renderSalesFormContent({ isModal: false })}
            </form>
          )}

          <div className="sales-status-tabs" role="tablist" aria-label="Filter deals by status">
            {['all', ...config.statuses].map((tabKey) => {
              const label = tabKey === 'all' ? 'All' : tabKey;
              const count = statusCounts[tabKey] ?? 0;
              function renderSalesFormContent({ isModal = false } = {}) {
    return (
      <>
        {isPriceLocked && (
          <div className="sales-lock-banner" role="status">
            <span className="sales-lock-banner-text">
              <Lock size={14} aria-hidden="true" />
              Quoted price is locked for standard edits.
            </span>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => {
                setIsRevising(true);
                setReferenceNo((prev) =>
                  incrementRevisionRef(prev || editingRecord?.referenceNo || '')
                );
              }}
            >
              <RefreshCw size={13} aria-hidden="true" /> Revise Quote
            </button>
          </div>
        )}
        {isRevising && (
          <div className="sales-revise-banner" role="status">
            <RefreshCw size={14} aria-hidden="true" />
            <span>
              Revision Mode ({referenceNo}) — items, discount, and pricing are
              unlocked.
            </span>
          </div>
        )}
        <div className="sales-quick-grid">
          <div className="dept-field">
            <label htmlFor="salesTitle">{config.titleLabel}</label>
            <input
              id="salesTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.titlePlaceholder}
              required
            />
          </div>

          <div className="dept-field">
            <label htmlFor="sales-meta-accountName">
              {config.accountLabel || 'Client / Company (TO:)'}
            </label>
            <input
              id="sales-meta-accountName"
              type="text"
              value={meta.accountName ?? ''}
              onChange={(e) =>
                setMeta((prev) => ({
                  ...prev,
                  accountName: e.target.value,
                }))
              }
              placeholder="e.g. Mangelese Construction Corp."
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAttn">Attention (Contact Person)</label>
            <input
              id="salesAttn"
              type="text"
              value={attnPerson}
              onChange={(e) => setAttnPerson(e.target.value)}
              placeholder="e.g. Mr. Saturnino Mangaoang"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesLocation">Client Location</label>
            <input
              id="salesLocation"
              type="text"
              value={clientLocation}
              onChange={(e) => setClientLocation(e.target.value)}
              placeholder="e.g. Talon Singko, Las Piñas City"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesMobile">Mobile No.</label>
            <input
              id="salesMobile"
              type="text"
              value={clientMobile}
              onChange={(e) => setClientMobile(e.target.value)}
              placeholder="e.g. 09998829088"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesEmail">Client Email</label>
            <input
              id="salesEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="e.g. client@company.com"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAmount">{config.amountLabel}</label>
            <input
              id="salesAmount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              disabled={isPriceLocked}
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesStatus">Status</label>
            <select
              id="salesStatus"
              value={status}
              onChange={(e) => handleFormStatusSelect(e.target.value)}
            >
              {config.statuses
                .filter(
                  (st) =>
                    st !== 'Cancelled' ||
                    (editingId &&
                      (editingRecord?.status === 'Approved' ||
                        editingRecord?.status === 'Cancelled'))
                )
                .map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="sales-items-box">
          <div className="dept-field">
            <label htmlFor="salesItemPicker">
              Quote / Order Items (2026 Pricelist &amp; Catalog — auto-computes
              Deal Value)
            </label>
            <div className="sales-items-picker">
              <select
                aria-label="Filter items by category"
                className="sales-category-select"
                value={selectedItemCategory}
                onChange={(e) => handleCategoryFilterChange(e.target.value)}
                disabled={isPriceLocked}
              >
                <option value="all">All Categories</option>
                {groupedCatalog.map(([groupName]) => (
                  <option key={groupName} value={groupName}>
                    {groupName}
                  </option>
                ))}
              </select>
              <select
                id="salesItemPicker"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                disabled={isPriceLocked}
              >
                {filteredGroupedCatalog.map(([groupName, groupItems]) => (
                  <optgroup key={groupName} label={groupName}>
                    {groupItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.shortName || item.name} —{' '}
                        {formatAmount(item.unitPrice)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label="Item quantity"
                type="number"
                min="1"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                disabled={isPriceLocked}
              />
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleAddLineItem}
                disabled={isPriceLocked}
              >
                <Plus size={14} aria-hidden="true" /> Add Item
              </button>
            </div>
          </div>

          {lineItems.length > 0 && (
            <div className="sales-items-list">
              {lineItems.map((item) => (
                <div key={item.id} className="sales-item-row">
                  <span>
                    <strong>{item.qty}×</strong> {item.name} @{' '}
                    {formatAmount(item.unitPrice)} ={' '}
                    <strong>{formatAmount(item.lineTotal)}</strong>
                  </span>
                  {!isPriceLocked && (
                    <button
                      type="button"
                      className="sales-item-remove"
                      onClick={() => handleRemoveLineItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="sales-discount-bar">
            <span>
              {lineItems.length > 0
                ? `Items Subtotal: ${formatAmount(itemsSubtotal)}`
                : 'Optional: set an upfront discount before quoting'}
            </span>
            <label className="sales-discount-input">
              <span>Discount (₱):</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={discount}
                onChange={(e) => handleDiscountChange(e.target.value)}
                disabled={isPriceLocked}
              />
            </label>
          </div>
        </div>

        {showAdvanced && (
          <div className="sales-advanced-panel">
            <div className="dept-form-grid">
              <div className="dept-field">
                <label htmlFor="salesCategory">Category</label>
                <select
                  id="salesCategory"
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
                <label htmlFor="salesRef">Reference #</label>
                <input
                  id="salesRef"
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder={`Auto (${config.referencePrefix}-...)`}
                />
              </div>

              <div className="dept-field">
                <label htmlFor="salesDate">Record Date</label>
                <input
                  id="salesDate"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>

              {config.extraFields
                .filter(
                  (field) =>
                    field.key !== 'accountName' &&
                    field.key !== 'dealStage' &&
                    field.key !== 'winProbability' &&
                    field.key !== 'channel' &&
                    field.key !== 'expectedCloseDate'
                )
                .map((field) => (
                  <div key={field.key} className="dept-field">
                    <label htmlFor={`sales-meta-${field.key}`}>
                      {field.label}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        id={`sales-meta-${field.key}`}
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`sales-meta-${field.key}`}
                        type={field.type || 'text'}
                        step={field.type === 'number' ? '1' : undefined}
                        min={
                          field.key === 'winProbability' ? '0' : undefined
                        }
                        max={
                          field.key === 'winProbability' ? '100' : undefined
                        }
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder || ''}
                      />
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="dept-form-actions">
          {showAdvanced && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional deal notes, next steps, or client requirements..."
            />
          )}
          {!isModal && (
            <button
              type="submit"
              className="dept-btn dept-btn-primary"
              disabled={saving}
            >
              <Plus size={15} aria-hidden="true" /> Add {config.entityLabel}
            </button>
          )}
          <button
            type="button"
            className="dept-btn dept-btn-soft"
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            {showAdvanced ? (
              <>
                <ChevronUp size={15} aria-hidden="true" /> Less Details
              </>
            ) : (
              <>
                <ChevronDown size={15} aria-hidden="true" /> More Details
              </>
            )}
          </button>
          {!isModal && (
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={resetForm}
            >
              <X size={15} aria-hidden="true" /> Cancel
            </button>
          )}
        </div>
      </>
    );
  }

  return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tabKey}
                  className={`sales-status-tab${statusFilter === tabKey ? ' is-active' : ''}`}
                  onClick={() => setStatusFilter(tabKey)}
                >
                  {label} ({count})
                </button>
              );
            })}
          </div>

          <div className="dept-toolbar">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search deal title, account, channel, or ref #..."
            />
            <label className="sales-date-filter">
              <span>From</span>
              <input
                aria-label="Filter from date"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </label>
            <label className="sales-date-filter">
              <span>To</span>
              <input
                aria-label="Filter to date"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </label>
            {(dateFrom || dateTo) && (
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                <X size={13} aria-hidden="true" /> Clear Dates
              </button>
            )}
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => exportDepartmentRecordsCsv('sales', filtered)}
            >
              <Download size={14} aria-hidden="true" /> Export CSV
            </button>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={handleExportPdf}
            >
              <FileText size={14} aria-hidden="true" /> Export PDF
            </button>
          </div>

          <div className="dept-table-wrap">
            <table className="dept-table">
              <thead>
                <tr>
                  <th>{config.titleLabel}</th>
                  <th>Pipeline Details</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="dept-empty">
                      No matching {config.entityLabel.toLowerCase()}s found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => {
                    const isExpanded = expandedRecordId === rec.id;
                    const items = Array.isArray(rec.metadata?.lineItems)
                      ? rec.metadata.lineItems
                      : [];
                    function renderSalesFormContent({ isModal = false } = {}) {
    return (
      <>
        {isPriceLocked && (
          <div className="sales-lock-banner" role="status">
            <span className="sales-lock-banner-text">
              <Lock size={14} aria-hidden="true" />
              Quoted price is locked for standard edits.
            </span>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => {
                setIsRevising(true);
                setReferenceNo((prev) =>
                  incrementRevisionRef(prev || editingRecord?.referenceNo || '')
                );
              }}
            >
              <RefreshCw size={13} aria-hidden="true" /> Revise Quote
            </button>
          </div>
        )}
        {isRevising && (
          <div className="sales-revise-banner" role="status">
            <RefreshCw size={14} aria-hidden="true" />
            <span>
              Revision Mode ({referenceNo}) — items, discount, and pricing are
              unlocked.
            </span>
          </div>
        )}
        <div className="sales-quick-grid">
          <div className="dept-field">
            <label htmlFor="salesTitle">{config.titleLabel}</label>
            <input
              id="salesTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.titlePlaceholder}
              required
            />
          </div>

          <div className="dept-field">
            <label htmlFor="sales-meta-accountName">
              {config.accountLabel || 'Client / Company (TO:)'}
            </label>
            <input
              id="sales-meta-accountName"
              type="text"
              value={meta.accountName ?? ''}
              onChange={(e) =>
                setMeta((prev) => ({
                  ...prev,
                  accountName: e.target.value,
                }))
              }
              placeholder="e.g. Mangelese Construction Corp."
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAttn">Attention (Contact Person)</label>
            <input
              id="salesAttn"
              type="text"
              value={attnPerson}
              onChange={(e) => setAttnPerson(e.target.value)}
              placeholder="e.g. Mr. Saturnino Mangaoang"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesLocation">Client Location</label>
            <input
              id="salesLocation"
              type="text"
              value={clientLocation}
              onChange={(e) => setClientLocation(e.target.value)}
              placeholder="e.g. Talon Singko, Las Piñas City"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesMobile">Mobile No.</label>
            <input
              id="salesMobile"
              type="text"
              value={clientMobile}
              onChange={(e) => setClientMobile(e.target.value)}
              placeholder="e.g. 09998829088"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesEmail">Client Email</label>
            <input
              id="salesEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="e.g. client@company.com"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAmount">{config.amountLabel}</label>
            <input
              id="salesAmount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              disabled={isPriceLocked}
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesStatus">Status</label>
            <select
              id="salesStatus"
              value={status}
              onChange={(e) => handleFormStatusSelect(e.target.value)}
            >
              {config.statuses
                .filter(
                  (st) =>
                    st !== 'Cancelled' ||
                    (editingId &&
                      (editingRecord?.status === 'Approved' ||
                        editingRecord?.status === 'Cancelled'))
                )
                .map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="sales-items-box">
          <div className="dept-field">
            <label htmlFor="salesItemPicker">
              Quote / Order Items (2026 Pricelist &amp; Catalog — auto-computes
              Deal Value)
            </label>
            <div className="sales-items-picker">
              <select
                aria-label="Filter items by category"
                className="sales-category-select"
                value={selectedItemCategory}
                onChange={(e) => handleCategoryFilterChange(e.target.value)}
                disabled={isPriceLocked}
              >
                <option value="all">All Categories</option>
                {groupedCatalog.map(([groupName]) => (
                  <option key={groupName} value={groupName}>
                    {groupName}
                  </option>
                ))}
              </select>
              <select
                id="salesItemPicker"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                disabled={isPriceLocked}
              >
                {filteredGroupedCatalog.map(([groupName, groupItems]) => (
                  <optgroup key={groupName} label={groupName}>
                    {groupItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.shortName || item.name} —{' '}
                        {formatAmount(item.unitPrice)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label="Item quantity"
                type="number"
                min="1"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                disabled={isPriceLocked}
              />
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleAddLineItem}
                disabled={isPriceLocked}
              >
                <Plus size={14} aria-hidden="true" /> Add Item
              </button>
            </div>
          </div>

          {lineItems.length > 0 && (
            <div className="sales-items-list">
              {lineItems.map((item) => (
                <div key={item.id} className="sales-item-row">
                  <span>
                    <strong>{item.qty}×</strong> {item.name} @{' '}
                    {formatAmount(item.unitPrice)} ={' '}
                    <strong>{formatAmount(item.lineTotal)}</strong>
                  </span>
                  {!isPriceLocked && (
                    <button
                      type="button"
                      className="sales-item-remove"
                      onClick={() => handleRemoveLineItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="sales-discount-bar">
            <span>
              {lineItems.length > 0
                ? `Items Subtotal: ${formatAmount(itemsSubtotal)}`
                : 'Optional: set an upfront discount before quoting'}
            </span>
            <label className="sales-discount-input">
              <span>Discount (₱):</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={discount}
                onChange={(e) => handleDiscountChange(e.target.value)}
                disabled={isPriceLocked}
              />
            </label>
          </div>
        </div>

        {showAdvanced && (
          <div className="sales-advanced-panel">
            <div className="dept-form-grid">
              <div className="dept-field">
                <label htmlFor="salesCategory">Category</label>
                <select
                  id="salesCategory"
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
                <label htmlFor="salesRef">Reference #</label>
                <input
                  id="salesRef"
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder={`Auto (${config.referencePrefix}-...)`}
                />
              </div>

              <div className="dept-field">
                <label htmlFor="salesDate">Record Date</label>
                <input
                  id="salesDate"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>

              {config.extraFields
                .filter(
                  (field) =>
                    field.key !== 'accountName' &&
                    field.key !== 'dealStage' &&
                    field.key !== 'winProbability' &&
                    field.key !== 'channel' &&
                    field.key !== 'expectedCloseDate'
                )
                .map((field) => (
                  <div key={field.key} className="dept-field">
                    <label htmlFor={`sales-meta-${field.key}`}>
                      {field.label}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        id={`sales-meta-${field.key}`}
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`sales-meta-${field.key}`}
                        type={field.type || 'text'}
                        step={field.type === 'number' ? '1' : undefined}
                        min={
                          field.key === 'winProbability' ? '0' : undefined
                        }
                        max={
                          field.key === 'winProbability' ? '100' : undefined
                        }
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder || ''}
                      />
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="dept-form-actions">
          {showAdvanced && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional deal notes, next steps, or client requirements..."
            />
          )}
          {!isModal && (
            <button
              type="submit"
              className="dept-btn dept-btn-primary"
              disabled={saving}
            >
              <Plus size={15} aria-hidden="true" /> Add {config.entityLabel}
            </button>
          )}
          <button
            type="button"
            className="dept-btn dept-btn-soft"
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            {showAdvanced ? (
              <>
                <ChevronUp size={15} aria-hidden="true" /> Less Details
              </>
            ) : (
              <>
                <ChevronDown size={15} aria-hidden="true" /> More Details
              </>
            )}
          </button>
          {!isModal && (
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={resetForm}
            >
              <X size={15} aria-hidden="true" /> Cancel
            </button>
          )}
        </div>
      </>
    );
  }

  return (
                      <Fragment key={rec.id}>
                        <tr
                          className={`sales-row-clickable${isExpanded ? ' is-expanded' : ''}`}
                          onClick={() =>
                            setExpandedRecordId((prev) =>
                              prev === rec.id ? null : rec.id
                            )
                          }
                        >
                          <td>
                            <div className="sales-deal-meta-line">
                              <span className="sales-ref-code">
                                {rec.referenceNo || '—'}
                              </span>
                              <span>•</span>
                              <span>{rec.category}</span>
                            </div>
                            <strong>{rec.title}</strong>
                            {rec.notes && (
                              <div
                                style={{
                                  fontSize: 11,
                                  color: 'var(--color-text-muted)',
                                  marginTop: 2,
                                }}
                              >
                                {rec.notes}
                              </div>
                            )}
                          </td>
                          <td>
                            <div
                              style={{
                                fontSize: 12,
                                color: 'var(--color-text-muted)',
                                display: 'grid',
                                gap: 3,
                              }}
                            >
                              {rec.metadata?.accountName && (
                                <span>
                                  <strong>Account:</strong>{' '}
                                  {rec.metadata.accountName}
                                </span>
                              )}
                              {items.length > 0 && (
                                <span>
                                  <strong>Items:</strong>{' '}
                                  {items.length} item
                                  {items.length === 1 ? '' : 's'} (click row to
                                  view)
                                </span>
                              )}
                              {Number(rec.metadata?.discount || 0) > 0 && (
                                <span>
                                  <strong>Upfront Discount:</strong> −
                                  {formatAmount(rec.metadata.discount)}
                                </span>
                              )}
                              {(() => {
                                const rowBadges =
                                  config.computeRowBadges?.(rec) || [];
                                if (rowBadges.length === 0) return null;
                                function renderSalesFormContent({ isModal = false } = {}) {
    return (
      <>
        {isPriceLocked && (
          <div className="sales-lock-banner" role="status">
            <span className="sales-lock-banner-text">
              <Lock size={14} aria-hidden="true" />
              Quoted price is locked for standard edits.
            </span>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => {
                setIsRevising(true);
                setReferenceNo((prev) =>
                  incrementRevisionRef(prev || editingRecord?.referenceNo || '')
                );
              }}
            >
              <RefreshCw size={13} aria-hidden="true" /> Revise Quote
            </button>
          </div>
        )}
        {isRevising && (
          <div className="sales-revise-banner" role="status">
            <RefreshCw size={14} aria-hidden="true" />
            <span>
              Revision Mode ({referenceNo}) — items, discount, and pricing are
              unlocked.
            </span>
          </div>
        )}
        <div className="sales-quick-grid">
          <div className="dept-field">
            <label htmlFor="salesTitle">{config.titleLabel}</label>
            <input
              id="salesTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={config.titlePlaceholder}
              required
            />
          </div>

          <div className="dept-field">
            <label htmlFor="sales-meta-accountName">
              {config.accountLabel || 'Client / Company (TO:)'}
            </label>
            <input
              id="sales-meta-accountName"
              type="text"
              value={meta.accountName ?? ''}
              onChange={(e) =>
                setMeta((prev) => ({
                  ...prev,
                  accountName: e.target.value,
                }))
              }
              placeholder="e.g. Mangelese Construction Corp."
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAttn">Attention (Contact Person)</label>
            <input
              id="salesAttn"
              type="text"
              value={attnPerson}
              onChange={(e) => setAttnPerson(e.target.value)}
              placeholder="e.g. Mr. Saturnino Mangaoang"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesLocation">Client Location</label>
            <input
              id="salesLocation"
              type="text"
              value={clientLocation}
              onChange={(e) => setClientLocation(e.target.value)}
              placeholder="e.g. Talon Singko, Las Piñas City"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesMobile">Mobile No.</label>
            <input
              id="salesMobile"
              type="text"
              value={clientMobile}
              onChange={(e) => setClientMobile(e.target.value)}
              placeholder="e.g. 09998829088"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesEmail">Client Email</label>
            <input
              id="salesEmail"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="e.g. client@company.com"
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesAmount">{config.amountLabel}</label>
            <input
              id="salesAmount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              disabled={isPriceLocked}
            />
          </div>

          <div className="dept-field">
            <label htmlFor="salesStatus">Status</label>
            <select
              id="salesStatus"
              value={status}
              onChange={(e) => handleFormStatusSelect(e.target.value)}
            >
              {config.statuses
                .filter(
                  (st) =>
                    st !== 'Cancelled' ||
                    (editingId &&
                      (editingRecord?.status === 'Approved' ||
                        editingRecord?.status === 'Cancelled'))
                )
                .map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="sales-items-box">
          <div className="dept-field">
            <label htmlFor="salesItemPicker">
              Quote / Order Items (2026 Pricelist &amp; Catalog — auto-computes
              Deal Value)
            </label>
            <div className="sales-items-picker">
              <select
                aria-label="Filter items by category"
                className="sales-category-select"
                value={selectedItemCategory}
                onChange={(e) => handleCategoryFilterChange(e.target.value)}
                disabled={isPriceLocked}
              >
                <option value="all">All Categories</option>
                {groupedCatalog.map(([groupName]) => (
                  <option key={groupName} value={groupName}>
                    {groupName}
                  </option>
                ))}
              </select>
              <select
                id="salesItemPicker"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                disabled={isPriceLocked}
              >
                {filteredGroupedCatalog.map(([groupName, groupItems]) => (
                  <optgroup key={groupName} label={groupName}>
                    {groupItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.shortName || item.name} —{' '}
                        {formatAmount(item.unitPrice)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                aria-label="Item quantity"
                type="number"
                min="1"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                disabled={isPriceLocked}
              />
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleAddLineItem}
                disabled={isPriceLocked}
              >
                <Plus size={14} aria-hidden="true" /> Add Item
              </button>
            </div>
          </div>

          {lineItems.length > 0 && (
            <div className="sales-items-list">
              {lineItems.map((item) => (
                <div key={item.id} className="sales-item-row">
                  <span>
                    <strong>{item.qty}×</strong> {item.name} @{' '}
                    {formatAmount(item.unitPrice)} ={' '}
                    <strong>{formatAmount(item.lineTotal)}</strong>
                  </span>
                  {!isPriceLocked && (
                    <button
                      type="button"
                      className="sales-item-remove"
                      onClick={() => handleRemoveLineItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="sales-discount-bar">
            <span>
              {lineItems.length > 0
                ? `Items Subtotal: ${formatAmount(itemsSubtotal)}`
                : 'Optional: set an upfront discount before quoting'}
            </span>
            <label className="sales-discount-input">
              <span>Discount (₱):</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={discount}
                onChange={(e) => handleDiscountChange(e.target.value)}
                disabled={isPriceLocked}
              />
            </label>
          </div>
        </div>

        {showAdvanced && (
          <div className="sales-advanced-panel">
            <div className="dept-form-grid">
              <div className="dept-field">
                <label htmlFor="salesCategory">Category</label>
                <select
                  id="salesCategory"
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
                <label htmlFor="salesRef">Reference #</label>
                <input
                  id="salesRef"
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder={`Auto (${config.referencePrefix}-...)`}
                />
              </div>

              <div className="dept-field">
                <label htmlFor="salesDate">Record Date</label>
                <input
                  id="salesDate"
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                />
              </div>

              {config.extraFields
                .filter(
                  (field) =>
                    field.key !== 'accountName' &&
                    field.key !== 'dealStage' &&
                    field.key !== 'winProbability' &&
                    field.key !== 'channel' &&
                    field.key !== 'expectedCloseDate'
                )
                .map((field) => (
                  <div key={field.key} className="dept-field">
                    <label htmlFor={`sales-meta-${field.key}`}>
                      {field.label}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        id={`sales-meta-${field.key}`}
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`sales-meta-${field.key}`}
                        type={field.type || 'text'}
                        step={field.type === 'number' ? '1' : undefined}
                        min={
                          field.key === 'winProbability' ? '0' : undefined
                        }
                        max={
                          field.key === 'winProbability' ? '100' : undefined
                        }
                        value={meta[field.key] ?? ''}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder || ''}
                      />
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="dept-form-actions">
          {showAdvanced && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional deal notes, next steps, or client requirements..."
            />
          )}
          {!isModal && (
            <button
              type="submit"
              className="dept-btn dept-btn-primary"
              disabled={saving}
            >
              <Plus size={15} aria-hidden="true" /> Add {config.entityLabel}
            </button>
          )}
          <button
            type="button"
            className="dept-btn dept-btn-soft"
            onClick={() => setShowAdvanced((prev) => !prev)}
          >
            {showAdvanced ? (
              <>
                <ChevronUp size={15} aria-hidden="true" /> Less Details
              </>
            ) : (
              <>
                <ChevronDown size={15} aria-hidden="true" /> More Details
              </>
            )}
          </button>
          {!isModal && (
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={resetForm}
            >
              <X size={15} aria-hidden="true" /> Cancel
            </button>
          )}
        </div>
      </>
    );
  }

  return (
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
                                );
                              })()}
                            </div>
                          </td>
                          <td className="sales-nowrap">
                            {formatAmount(rec.amount)}
                          </td>
                          <td className="sales-nowrap">{rec.recordDate}</td>
                          <td onClick={(e) => e.stopPropagation()}>
                            {(() => {
                              const rowStatuses =
                                rec.status === 'Cancelled'
                                  ? ['Cancelled']
                                  : rec.status === 'Approved'
                                    ? ['Approved', 'Cancelled']
                                    : rec.status === 'Served'
                                      ? ['Served', 'Approved']
                                      : ['Quoted', 'Served', 'Approved'];
                              return (
                                <select
                                  className="dept-status-select"
                                  data-tone={
                                    config.statusTones[rec.status] || 'neutral'
                                  }
                                  aria-label={`Status for ${rec.title}`}
                                  value={rec.status}
                                  disabled={rec.status === 'Cancelled'}
                                  onChange={(e) =>
                                    handleStatusSelectChange(rec, e.target.value)
                                  }
                                >
                                  {rowStatuses.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              );
                            })()}
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              {rec.status !== 'Cancelled' && (
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-soft"
                                  onClick={() => handleStartEdit(rec)}
                                  aria-label={`Edit ${rec.title}`}
                                >
                                  <Edit3 size={14} aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="sales-expanded-row">
                            <td colSpan={6}>
                              <div className="sales-expanded-box">
                                <div className="sales-expanded-meta">
                                  <span>
                                    <strong>Reference #:</strong>{' '}
                                    {rec.referenceNo || '—'}
                                  </span>
                                  <span>
                                    <strong>Category:</strong> {rec.category}
                                  </span>
                                  <span>
                                    <strong>Client / Account:</strong>{' '}
                                    {rec.metadata?.accountName || '—'}
                                  </span>
                                  <span>
                                    <strong>Channel:</strong>{' '}
                                    {rec.metadata?.channel ||
                                      config.defaultChannel}
                                  </span>
                                  <span>
                                    <strong>Record Date:</strong>{' '}
                                    {rec.recordDate || '—'}
                                  </span>
                                  {rec.metadata?.attnPerson && (
                                    <span>
                                      <strong>Attention:</strong>{' '}
                                      {rec.metadata.attnPerson}
                                    </span>
                                  )}
                                  {rec.metadata?.clientMobile && (
                                    <span>
                                      <strong>Mobile No.:</strong>{' '}
                                      {rec.metadata.clientMobile}
                                    </span>
                                  )}
                                  {rec.metadata?.clientLocation && (
                                    <span>
                                      <strong>Location:</strong>{' '}
                                      {rec.metadata.clientLocation}
                                    </span>
                                  )}
                                  {rec.metadata?.clientEmail && (
                                    <span>
                                      <strong>Email:</strong>{' '}
                                      {rec.metadata.clientEmail}
                                    </span>
                                  )}
                                  {rec.metadata?.servedVia && (
                                    <span>
                                      <strong>Served Via:</strong>{' '}
                                      {rec.metadata.servedVia}
                                      {rec.metadata?.servedAt
                                        ? ` (${rec.metadata.servedAt})`
                                        : ''}
                                    </span>
                                  )}
                                  {rec.status === 'Cancelled' &&
                                    rec.metadata?.cancelledAt && (
                                      <span>
                                        <strong>Cancelled Date:</strong>{' '}
                                        {rec.metadata.cancelledAt}
                                      </span>
                                    )}
                                  {rec.status === 'Cancelled' &&
                                    rec.metadata?.cancelReason && (
                                      <span>
                                        <strong>Cancellation Reason:</strong>{' '}
                                        {rec.metadata.cancelReason}
                                      </span>
                                    )}
                                </div>

                                {items.length > 0 && (
                                  <div className="sales-items-list">
                                    {items.map((li) => (
                                      <div
                                        key={`${rec.id}-${li.id}`}
                                        className="sales-item-row"
                                      >
                                        <span>
                                          <strong>{li.qty}×</strong> {li.name} @{' '}
                                          {formatAmount(li.unitPrice)}
                                        </span>
                                        <strong>
                                          {formatAmount(li.lineTotal)}
                                        </strong>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {rec.notes && (
                                  <div
                                    style={{
                                      fontSize: 12,
                                      color: 'var(--color-text-muted)',
                                    }}
                                  >
                                    <strong>Notes:</strong> {rec.notes}
                                  </div>
                                )}

                                <div className="sales-expanded-footer">
                                  <span
                                    style={{
                                      fontSize: 13,
                                      fontWeight: 700,
                                      color: 'var(--color-text-primary)',
                                    }}
                                  >
                                    Total: {formatAmount(rec.amount)}
                                    {Number(rec.metadata?.discount || 0) > 0 &&
                                      ` (after −${formatAmount(rec.metadata.discount)} discount)`}
                                  </span>
                                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      className="dept-btn dept-btn-primary"
                                      onClick={() => handleExportSinglePdf(rec)}
                                    >
                                      <FileText size={14} aria-hidden="true" />{' '}
                                      Export to PDF
                                    </button>
                                    {(rec.status === 'Quoted' ||
                                      rec.status === 'Served') && (
                                      <button
                                        type="button"
                                        className="dept-btn dept-btn-soft"
                                        onClick={() =>
                                          handleExportSinglePdf(rec, true)
                                        }
                                      >
                                        <Printer size={14} aria-hidden="true" />{' '}
                                        Export Stamped PDF
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {pendingStatusChange &&
        createPortal(
          <div
            className="sales-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="salesConfirmModalTitle"
          >
            <div className="sales-modal">
              <h4 id="salesConfirmModalTitle">
                {pendingStatusChange.nextStatus === 'Cancelled'
                  ? 'Cancel Approved Quotation'
                  : pendingStatusChange.nextStatus === 'Served'
                    ? 'Mark Quotation as Served'
                    : `Confirm ${pendingStatusChange.nextStatus} Status`}
              </h4>
              <p>
                {pendingStatusChange.nextStatus === 'Cancelled' ? (
                  <>
                    Are you sure you want to cancel{' '}
                    <strong>{pendingStatusChange.record.title}</strong>? It will
                    remain in the log for audit traceability and be excluded
                    from Approved Revenue and Total Pipeline Value.
                  </>
                ) : pendingStatusChange.nextStatus === 'Served' ? (
                  <>
                    Choose how{' '}
                    <strong>{pendingStatusChange.record.title}</strong> was
                    served to the client before confirming:
                  </>
                ) : (
                  <>
                    Are you sure you want to mark{' '}
                    <strong>{pendingStatusChange.record.title}</strong> as{' '}
                    <strong>{pendingStatusChange.nextStatus}</strong>?
                  </>
                )}
              </p>
              {pendingStatusChange.nextStatus === 'Served' && (
                <div
                  className="sales-modal-field"
                  role="radiogroup"
                  aria-label="Served channel"
                >
                  <label>Served Via *</label>
                  <div className="sales-served-options">
                    {['Viber', 'Email'].map((channelOption) => (
                      <button
                        key={channelOption}
                        type="button"
                        role="radio"
                        aria-checked={servedVia === channelOption}
                        className={`sales-served-option${
                          servedVia === channelOption ? ' is-selected' : ''
                        }`}
                        onClick={() => setServedVia(channelOption)}
                      >
                        {channelOption}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {pendingStatusChange.nextStatus === 'Cancelled' && (
                <div className="sales-modal-field">
                  <label htmlFor="salesCancelReasonInput">
                    Cancellation Reason *
                  </label>
                  <textarea
                    id="salesCancelReasonInput"
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="e.g. Client requested cancellation / postponed project"
                    autoFocus
                  />
                </div>
              )}
              <div className="sales-modal-actions">
                <button
                  type="button"
                  className="dept-btn dept-btn-soft"
                  onClick={() => {
                    setPendingStatusChange(null);
                    setCancelReason('');
                    setServedVia('');
                  }}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="dept-btn dept-btn-primary"
                  disabled={
                    (pendingStatusChange.nextStatus === 'Cancelled' &&
                      !cancelReason.trim()) ||
                    (pendingStatusChange.nextStatus === 'Served' && !servedVia)
                  }
                  onClick={handleConfirmStatusChange}
                >
                  {pendingStatusChange.nextStatus === 'Cancelled'
                    ? 'Confirm Cancellation'
                    : `Confirm ${pendingStatusChange.nextStatus}`}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <DepartmentEditModal
        isOpen={Boolean(editingId)}
        wide
        className="sales-division-scope"
        title={`Edit ${config.entityLabel}`}
        referenceNo={referenceNo || editingRecord?.referenceNo || editingId}
        onClose={resetForm}
        onSubmit={handleSubmit}
        saving={saving}
        summary={
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span>
              Status: <strong>{status}</strong>
              {lineItems.length > 0 ? ` · ${lineItems.length} item(s)` : ''}
            </span>
            <span>
              {config.amountLabel}:{' '}
              <strong>{formatAmount(Number(amount || 0))}</strong>
            </span>
          </div>
        }
      >
        {renderSalesFormContent({ isModal: true })}
      </DepartmentEditModal>
    </DashboardView>
  );
}
