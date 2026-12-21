import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useSearchParams } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Check,
  ChevronDown,
  Clock,
  Download,
  Edit3,
  FileText,
  Lock,
  PhoneCall,
  Plug,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { DepartmentEditModal } from '@/components/departments/department-edit-modal';
import {
  COLLECTION_PAYMENT_PLANS,
  COLLECTION_STAGES_CONFIG,
  COLLECTION_STAGE_PATHS,
  computeAutoAgedState,
  computeDaysPastDue,
  computeTwoGivesSplit,
  formatPhp,
  getAgingBucketFromDpd,
  getDpdBadge,
  getNextCollectionStage,
  getTargetCollectionStageForDpd,
  isInactiveCollectionRecord,
  isSplitPaymentPlan,
  normalizeCollectionPaymentPlan,
} from '@/config/credit-collection-config';
import {
  createDepartmentRecord,
  deleteDepartmentRecord,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import {
  syncCollectionPaymentToAccountingAr,
  syncOverdueArInvoices,
} from '@/services/credit-collection-sync';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/credit-collection.css';

const COLLECTION_STAGE_TABS = [
  {
    label: '1. Pre-Due',
    path: '/credit-collection/collection-stages/preventive-pre-due',
  },
  {
    label: '2. Soft (1–30d)',
    path: '/credit-collection/collection-stages/soft-early-stage',
  },
  {
    label: '3. Hard (31–90d)',
    path: '/credit-collection/collection-stages/hard-late-stage',
  },
  {
    label: '4. Agency & Legal (90+d)',
    path: '/credit-collection/collection-stages/third-party-legal',
  },
];

function exportCollectionCsv(slug, records) {
  const headers = [
    'Reference #',
    'Client Name',
    'Invoice / Account',
    'Collection Stage',
    'Aging Bucket',
    'Amount Due (PHP)',
    'Credit Term',
    'Due Date',
    'Days Past Due',
    'Last Follow-Up',
    'Status',
    'Notes',
  ];

  const esc = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = records.map((rec) => {
    const dpd = computeDaysPastDue(rec.metadata?.dueDate);
    const dpdText =
      rec.status === 'Collected'
        ? 'Settled'
        : dpd === null
          ? ''
          : dpd > 0
            ? `${dpd}`
            : '0';

    return [
      rec.referenceNo || '',
      rec.metadata?.clientName || '',
      rec.title || '',
      rec.division || '',
      rec.category || getAgingBucketFromDpd(dpd),
      Number(rec.amount || 0).toFixed(2),
      rec.metadata?.creditTerm || '',
      rec.metadata?.dueDate || '',
      dpdText,
      rec.metadata?.lastFollowUp || '',
      rec.status || '',
      rec.notes || '',
    ]
      .map(esc)
      .join(',');
  });

  const csv = [headers.map(esc).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lgchem-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function CollectionStagesPage({ divisionTitle }) {
  const config =
    COLLECTION_STAGES_CONFIG[divisionTitle] ||
    COLLECTION_STAGES_CONFIG['Preventive & Pre-Due Follow-Up'];

  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentPlanFilter, setPaymentPlanFilter] = useState('all');
  const [searchParams] = useSearchParams();
  const [quickChip, setQuickChip] = useState(() =>
    searchParams.get('filter') === 'overdue' ? 'overdue' : 'all'
  );
  const [sortBy, setSortBy] = useState('dpd-desc');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [movingByDpd, setMovingByDpd] = useState(false);
  const [syncNotice, setSyncNotice] = useState(null);

  // Partial Payment Modal state (US-2.6)
  const [paymentRecord, setPaymentRecord] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(
    COLLECTION_PAYMENT_PLANS[1]
  );
  const [recordingPayment, setRecordingPayment] = useState(false);

  const nextStage = getNextCollectionStage(divisionTitle);

  // Core + locked metadata fields (docs/technical/api-contract.md)
  const [clientName, setClientName] = useState('');
  const [title, setTitle] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [amount, setAmount] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [creditTerm, setCreditTerm] = useState(config.creditTermOptions[0]);
  const [dueDate, setDueDate] = useState('');
  const [lastFollowUp, setLastFollowUp] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState(config.statuses[0]);
  const [notes, setNotes] = useState('');
  const [manualStageOverride, setManualStageOverride] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        setRefreshTick((tick) => tick + 1);
      }
    }
    function handleWindowFocus() {
      setRefreshTick((tick) => tick + 1);
    }
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  const seededDivisionsRef = useRef(new Set());
  const formPanelRef = useRef(null);
  const clientInputRef = useRef(null);
  const paymentInputRef = useRef(null);

  useEffect(() => {
    setIsFormOpen(false);
    setEditingId(null);
    setConfirmDeleteId(null);
    setOpenMenuId(null);
    setPaymentRecord(null);
    setSyncNotice(null);
    setSearch('');
    setStatusFilter('all');
    setPaymentPlanFilter('all');
    setQuickChip(searchParams.get('filter') === 'overdue' ? 'overdue' : 'all');
    setManualStageOverride(false);
    setClientName('');
    setTitle('');
    setReferenceNo('');
    setAmount('');
    setCreditLimit('');
    setCreditTerm(config.creditTermOptions[0]);
    setDueDate('');
    setLastFollowUp(new Date().toISOString().slice(0, 10));
    setStatus(config.statuses[0]);
    setNotes('');
  }, [divisionTitle, config]);

  useEffect(() => {
    if (!isFormOpen || editingId) return undefined;
    const timer = window.setTimeout(() => {
      const prefersReduced = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      formPanelRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
      clientInputRef.current?.focus({ preventScroll: true });
    }, 30);

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsFormOpen(false);
        setEditingId(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    const liveAgingSummary = liveDpdPreview ? (
    <div className="cc-live-preview" role="status" aria-live="polite">
      <span>Live Aging Assessment:</span>
      <span className="dept-inline-pill" data-tone={liveDpdPreview.badge.tone}>
        {liveDpdPreview.badge.label}
      </span>
      <span className="dept-inline-pill" data-tone="info">
        {liveDpdPreview.bucket}
      </span>
      {liveDpdPreview.isDifferentStage && !manualStageOverride && (
        <span className="dept-inline-pill" data-tone="warning">
          Auto-routes to: {liveDpdPreview.recommendedStage}
        </span>
      )}
      {isSplitPaymentPlan(creditTerm) && Number(amount || 0) > 0 && (() => {
        const split = computeTwoGivesSplit(amount);
        return (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% DP: {formatPhp(split.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% Upon Delivery: {formatPhp(split.afterDelivery)}
            </span>
          </div>
        );
      })()}
    </div>
  ) : null;

  function renderStageFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="colClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="colClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Eastside Builders & Dev Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTitle">{config.titleLabel} *</label>
          <input
            id="colTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colRef">Reference / Invoice #</label>
          <input
            id="colRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colAmount">Amount Due (PHP) *</label>
          <input
            id="colAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colLimit">Credit Limit (PHP)</label>
          <input
            id="colLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTerm">Payment Plan / Settlement Method</label>
          <select
            id="colTerm"
            value={creditTerm}
            onChange={(e) => setCreditTerm(e.target.value)}
          >
            {config.creditTermOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="colDueDate">Invoice Due Date *</label>
          <input
            id="colDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby="colDueDateHint"
            required
          />
          <span id="colDueDateHint" className="cc-field-hint">
            Days Past Due and Aging Bucket calculate automatically.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="colLastFollowUp">Last Follow-Up Date</label>
          <input
            id="colLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colStatus">Collection Status</label>
          <select
            id="colStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses
              .filter((st) => st !== 'Void')
              .map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
          </select>
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="colNotes">Follow-Up / Escalation Notes</label>
          <input
            id="colNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="SOA sent date, promised payment date, demand letter #, or agency reference..."
          />
        </div>

        {editingId && (
          <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
            <label className="cc-override-toggle">
              <input
                type="checkbox"
                checked={manualStageOverride}
                onChange={(e) => setManualStageOverride(e.target.checked)}
              />
              <span>
                <strong>Manual Stage Lock</strong> — keep this account in{' '}
                <em>{divisionTitle}</em> and skip automatic DPD stage routing
              </span>
            </label>
          </div>
        )}
      </div>
    );
  }

  return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFormOpen, editingId]);

  useEffect(() => {
    if (!paymentRecord) return undefined;
    const timer = window.setTimeout(() => {
      paymentInputRef.current?.focus();
    }, 30);

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setPaymentRecord(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    const liveAgingSummary = liveDpdPreview ? (
    <div className="cc-live-preview" role="status" aria-live="polite">
      <span>Live Aging Assessment:</span>
      <span className="dept-inline-pill" data-tone={liveDpdPreview.badge.tone}>
        {liveDpdPreview.badge.label}
      </span>
      <span className="dept-inline-pill" data-tone="info">
        {liveDpdPreview.bucket}
      </span>
      {liveDpdPreview.isDifferentStage && !manualStageOverride && (
        <span className="dept-inline-pill" data-tone="warning">
          Auto-routes to: {liveDpdPreview.recommendedStage}
        </span>
      )}
      {isSplitPaymentPlan(creditTerm) && Number(amount || 0) > 0 && (() => {
        const split = computeTwoGivesSplit(amount);
        return (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% DP: {formatPhp(split.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% Upon Delivery: {formatPhp(split.afterDelivery)}
            </span>
          </div>
        );
      })()}
    </div>
  ) : null;

  function renderStageFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="colClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="colClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Eastside Builders & Dev Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTitle">{config.titleLabel} *</label>
          <input
            id="colTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colRef">Reference / Invoice #</label>
          <input
            id="colRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colAmount">Amount Due (PHP) *</label>
          <input
            id="colAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colLimit">Credit Limit (PHP)</label>
          <input
            id="colLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTerm">Payment Plan / Settlement Method</label>
          <select
            id="colTerm"
            value={creditTerm}
            onChange={(e) => setCreditTerm(e.target.value)}
          >
            {config.creditTermOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="colDueDate">Invoice Due Date *</label>
          <input
            id="colDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby="colDueDateHint"
            required
          />
          <span id="colDueDateHint" className="cc-field-hint">
            Days Past Due and Aging Bucket calculate automatically.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="colLastFollowUp">Last Follow-Up Date</label>
          <input
            id="colLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colStatus">Collection Status</label>
          <select
            id="colStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses
              .filter((st) => st !== 'Void')
              .map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
          </select>
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="colNotes">Follow-Up / Escalation Notes</label>
          <input
            id="colNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="SOA sent date, promised payment date, demand letter #, or agency reference..."
          />
        </div>

        {editingId && (
          <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
            <label className="cc-override-toggle">
              <input
                type="checkbox"
                checked={manualStageOverride}
                onChange={(e) => setManualStageOverride(e.target.checked)}
              />
              <span>
                <strong>Manual Stage Lock</strong> — keep this account in{' '}
                <em>{divisionTitle}</em> and skip automatic DPD stage routing
              </span>
            </label>
          </div>
        )}
      </div>
    );
  }

  return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [paymentRecord]);

  useEffect(() => {
    if (!openMenuId) return undefined;
    function handleDocClick(event) {
      if (!event.target.closest('.cc-menu-wrap')) {
        setOpenMenuId(null);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpenMenuId(null);
    }
    document.addEventListener('click', handleDocClick);
    window.addEventListener('keydown', handleKeyDown);
    const liveAgingSummary = liveDpdPreview ? (
    <div className="cc-live-preview" role="status" aria-live="polite">
      <span>Live Aging Assessment:</span>
      <span className="dept-inline-pill" data-tone={liveDpdPreview.badge.tone}>
        {liveDpdPreview.badge.label}
      </span>
      <span className="dept-inline-pill" data-tone="info">
        {liveDpdPreview.bucket}
      </span>
      {liveDpdPreview.isDifferentStage && !manualStageOverride && (
        <span className="dept-inline-pill" data-tone="warning">
          Auto-routes to: {liveDpdPreview.recommendedStage}
        </span>
      )}
      {isSplitPaymentPlan(creditTerm) && Number(amount || 0) > 0 && (() => {
        const split = computeTwoGivesSplit(amount);
        return (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% DP: {formatPhp(split.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% Upon Delivery: {formatPhp(split.afterDelivery)}
            </span>
          </div>
        );
      })()}
    </div>
  ) : null;

  function renderStageFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="colClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="colClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Eastside Builders & Dev Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTitle">{config.titleLabel} *</label>
          <input
            id="colTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colRef">Reference / Invoice #</label>
          <input
            id="colRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colAmount">Amount Due (PHP) *</label>
          <input
            id="colAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colLimit">Credit Limit (PHP)</label>
          <input
            id="colLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTerm">Payment Plan / Settlement Method</label>
          <select
            id="colTerm"
            value={creditTerm}
            onChange={(e) => setCreditTerm(e.target.value)}
          >
            {config.creditTermOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="colDueDate">Invoice Due Date *</label>
          <input
            id="colDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby="colDueDateHint"
            required
          />
          <span id="colDueDateHint" className="cc-field-hint">
            Days Past Due and Aging Bucket calculate automatically.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="colLastFollowUp">Last Follow-Up Date</label>
          <input
            id="colLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colStatus">Collection Status</label>
          <select
            id="colStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses
              .filter((st) => st !== 'Void')
              .map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
          </select>
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="colNotes">Follow-Up / Escalation Notes</label>
          <input
            id="colNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="SOA sent date, promised payment date, demand letter #, or agency reference..."
          />
        </div>

        {editingId && (
          <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
            <label className="cc-override-toggle">
              <input
                type="checkbox"
                checked={manualStageOverride}
                onChange={(e) => setManualStageOverride(e.target.checked)}
              />
              <span>
                <strong>Manual Stage Lock</strong> — keep this account in{' '}
                <em>{divisionTitle}</em> and skip automatic DPD stage routing
              </span>
            </label>
          </div>
        )}
      </div>
    );
  }

  return () => {
      document.removeEventListener('click', handleDocClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  useEffect(() => {
    let active = true;
    listDepartmentRecords('credit-collection', divisionTitle)
      .then(async (data) => {
        if (!active) return;
        const list = (Array.isArray(data) ? data : []).filter(
          (rec) => rec.division === divisionTitle
        );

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
            const entry = await createDepartmentRecord('credit-collection', {
              ...seed,
              division: divisionTitle,
              recordDate: seed.recordDate || today,
            });
            created.push(entry);
          }
          if (active) setRecords(created);
          return;
        }

        // Automatic Payment Aging & Stage Routing (respects manualStageOverride)
        const today = new Date().toISOString().slice(0, 10);
        const remaining = [];
        let autoMovedCount = 0;
        let lastAutoTarget = null;

        for (const rec of list) {
          const aged = computeAutoAgedState(rec);
          if (!aged.needsUpdate) {
            remaining.push(rec);
            continue;
          }

          let nextNotes = rec.notes || '';
          if (aged.stageChanged) {
            const autoTag = `[${today}] Auto-aged to ${aged.nextDivision}`;
            if (!nextNotes.includes(autoTag)) {
              const detail = `${autoTag} (${aged.dpd > 0 ? `${aged.dpd}d past due` : 'pre-due'})`;
              nextNotes = nextNotes ? `${nextNotes} | ${detail}` : detail;
            }
          }

          const updated = await updateDepartmentRecord(
            'credit-collection',
            rec.id,
            {
              division: aged.nextDivision,
              category: aged.nextCategory,
              status: aged.nextStatus,
              notes: nextNotes,
            }
          );

          if (updated && aged.stageChanged) {
            autoMovedCount += 1;
            lastAutoTarget = aged.nextDivision;
          } else {
            remaining.push(updated || rec);
          }
        }

        if (!active) return;

        // Auto-sync open & reconciled/voided Accounting AR invoices on stage load
        let mergedRecords = remaining;
        try {
          const arSync = await syncOverdueArInvoices(divisionTitle, remaining);
          if (active && arSync) {
            if (arSync.updatedRecords?.length > 0) {
              const updatedMap = new Map(
                arSync.updatedRecords.map((u) => [u.id, u])
              );
              mergedRecords = mergedRecords.map((item) =>
                updatedMap.get(item.id) || item
              );
            }
            if (arSync.createdRecords?.length > 0) {
              mergedRecords = [...arSync.createdRecords, ...mergedRecords];
            }
          }
        } catch {
          // Non-blocking AR auto-sync on load
        }

        if (!active) return;
        setRecords(mergedRecords);
        if (autoMovedCount > 0) {
          setSyncNotice({
            tone: 'info',
            message: `Auto-aged ${autoMovedCount} account${autoMovedCount === 1 ? '' : 's'} to ${autoMovedCount === 1 ? 'its' : 'their'} matching DPD collection stage.`,
            ...(lastAutoTarget && COLLECTION_STAGE_PATHS[lastAutoTarget]
              ? {
                  linkTo: COLLECTION_STAGE_PATHS[lastAutoTarget],
                  linkLabel: `View ${lastAutoTarget} →`,
                }
              : {}),
          });
        }
      })
      .catch(() => {
        if (active) setRecords([]);
      });

    const liveAgingSummary = liveDpdPreview ? (
    <div className="cc-live-preview" role="status" aria-live="polite">
      <span>Live Aging Assessment:</span>
      <span className="dept-inline-pill" data-tone={liveDpdPreview.badge.tone}>
        {liveDpdPreview.badge.label}
      </span>
      <span className="dept-inline-pill" data-tone="info">
        {liveDpdPreview.bucket}
      </span>
      {liveDpdPreview.isDifferentStage && !manualStageOverride && (
        <span className="dept-inline-pill" data-tone="warning">
          Auto-routes to: {liveDpdPreview.recommendedStage}
        </span>
      )}
      {isSplitPaymentPlan(creditTerm) && Number(amount || 0) > 0 && (() => {
        const split = computeTwoGivesSplit(amount);
        return (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% DP: {formatPhp(split.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% Upon Delivery: {formatPhp(split.afterDelivery)}
            </span>
          </div>
        );
      })()}
    </div>
  ) : null;

  function renderStageFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="colClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="colClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Eastside Builders & Dev Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTitle">{config.titleLabel} *</label>
          <input
            id="colTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colRef">Reference / Invoice #</label>
          <input
            id="colRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colAmount">Amount Due (PHP) *</label>
          <input
            id="colAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colLimit">Credit Limit (PHP)</label>
          <input
            id="colLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTerm">Payment Plan / Settlement Method</label>
          <select
            id="colTerm"
            value={creditTerm}
            onChange={(e) => setCreditTerm(e.target.value)}
          >
            {config.creditTermOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="colDueDate">Invoice Due Date *</label>
          <input
            id="colDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby="colDueDateHint"
            required
          />
          <span id="colDueDateHint" className="cc-field-hint">
            Days Past Due and Aging Bucket calculate automatically.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="colLastFollowUp">Last Follow-Up Date</label>
          <input
            id="colLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colStatus">Collection Status</label>
          <select
            id="colStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses
              .filter((st) => st !== 'Void')
              .map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
          </select>
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="colNotes">Follow-Up / Escalation Notes</label>
          <input
            id="colNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="SOA sent date, promised payment date, demand letter #, or agency reference..."
          />
        </div>

        {editingId && (
          <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
            <label className="cc-override-toggle">
              <input
                type="checkbox"
                checked={manualStageOverride}
                onChange={(e) => setManualStageOverride(e.target.checked)}
              />
              <span>
                <strong>Manual Stage Lock</strong> — keep this account in{' '}
                <em>{divisionTitle}</em> and skip automatic DPD stage routing
              </span>
            </label>
          </div>
        )}
      </div>
    );
  }

  return () => {
      active = false;
    };
  }, [divisionTitle, config, refreshTick]);

  const kpis = useMemo(() => config.computeKpis(records), [config, records]);

  const chipCounts = useMemo(() => {
    let overdue = 0;
    let needsFollowUp = 0;
    let partial = 0;
    let collected = 0;
    records.forEach((rec) => {
      const dpd = computeDaysPastDue(rec.metadata?.dueDate);
      if (rec.status === 'Collected') {
        collected += 1;
        return;
      }
      if ((dpd !== null && dpd > 0) || rec.status === 'Overdue') overdue += 1;
      if (rec.status === 'Pending' || rec.status === 'Follow-Up Sent') {
        needsFollowUp += 1;
      }
      if (rec.status === 'Partial Paid') partial += 1;
    });
    return {
      all: records.length,
      overdue,
      needsFollowUp,
      partial,
      collected,
    };
  }, [records]);

  const liveDpdPreview = useMemo(() => {
    if (!dueDate) return null;
    const dpd = computeDaysPastDue(dueDate);
    const recommendedStage = getTargetCollectionStageForDpd(dpd);
    return {
      badge: getDpdBadge(dueDate, status),
      bucket: getAgingBucketFromDpd(dpd),
      recommendedStage,
      isDifferentStage: recommendedStage !== divisionTitle,
    };
  }, [dueDate, status, divisionTitle]);

  const agedOutRecords = useMemo(() => {
    return records
      .filter((rec) => {
        if (isInactiveCollectionRecord(rec)) return false;
        if (rec.metadata?.manualStageOverride) return false;
        const dpd = computeDaysPastDue(rec.metadata?.dueDate);
        if (dpd === null) return false;
        const target = getTargetCollectionStageForDpd(dpd);
        return target !== divisionTitle;
      })
      .map((rec) => {
        const dpd = computeDaysPastDue(rec.metadata?.dueDate);
        return {
          rec,
          dpd,
          targetStage: getTargetCollectionStageForDpd(dpd),
        };
      });
  }, [records, divisionTitle]);

  const overdueSummary = useMemo(() => {
    const list = records
      .filter((rec) => {
        if (isInactiveCollectionRecord(rec)) return false;
        const dpd = computeDaysPastDue(rec.metadata?.dueDate);
        return (dpd !== null && dpd > 0) || rec.status === 'Overdue';
      })
      .map((rec) => ({
        id: rec.id,
        clientName:
          rec.metadata?.clientName || rec.metadata?.customerName || rec.title,
        amount: Number(rec.amount || 0),
        dpd: Math.max(0, computeDaysPastDue(rec.metadata?.dueDate) ?? 0),
      }))
      .sort((a, b) => b.dpd - a.dpd || b.amount - a.amount);

    return {
      count: list.length,
      total: list.reduce((sum, item) => sum + item.amount, 0),
      topAccounts: list.slice(0, 3),
    };
  }, [records]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    paymentPlanFilter !== 'all' ||
    quickChip !== 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((rec) => {
      const dpd = computeDaysPastDue(rec.metadata?.dueDate);
      const metaText = [
        rec.metadata?.clientName,
        rec.metadata?.creditTerm,
        rec.metadata?.dueDate,
        rec.metadata?.lastFollowUp,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        !q ||
        (rec.title || '').toLowerCase().includes(q) ||
        (rec.referenceNo || '').toLowerCase().includes(q) ||
        (rec.category || '').toLowerCase().includes(q) ||
        (rec.notes || '').toLowerCase().includes(q) ||
        metaText.includes(q);

      const matchesStatus =
        statusFilter === 'all' || rec.status === statusFilter;

      const matchesPaymentPlan =
        paymentPlanFilter === 'all' ||
        normalizeCollectionPaymentPlan(
          rec.metadata?.creditTerm || rec.metadata?.creditTerms
        ) === paymentPlanFilter;

      const matchesChip =
        quickChip === 'all' ||
        (quickChip === 'overdue' &&
          !isInactiveCollectionRecord(rec) &&
          ((dpd !== null && dpd > 0) || rec.status === 'Overdue')) ||
        (quickChip === 'followup' &&
          !isInactiveCollectionRecord(rec) &&
          (rec.status === 'Pending' || rec.status === 'Follow-Up Sent')) ||
        (quickChip === 'partial' && rec.status === 'Partial Paid') ||
        (quickChip === 'collected' && rec.status === 'Collected');

      return (
        matchesSearch && matchesStatus && matchesPaymentPlan && matchesChip
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'dpd-desc') {
        const da =
          a.status === 'Collected'
            ? -99999
            : (computeDaysPastDue(a.metadata?.dueDate) ?? -9999);
        const db =
          b.status === 'Collected'
            ? -99999
            : (computeDaysPastDue(b.metadata?.dueDate) ?? -9999);
        return db - da;
      }
      if (sortBy === 'amount-desc') {
        return Number(b.amount || 0) - Number(a.amount || 0);
      }
      if (sortBy === 'due-asc') {
        const da = a.metadata?.dueDate || '9999-12-31';
        const db = b.metadata?.dueDate || '9999-12-31';
        return da.localeCompare(db);
      }
      return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
    });
  }, [records, search, statusFilter, quickChip, sortBy]);

  const filteredSummary = useMemo(() => {
    const totalAmount = filtered.reduce(
      (sum, rec) => sum + Number(rec.amount || 0),
      0
    );
    const openAmount = filtered
      .filter((rec) => rec.status !== 'Collected')
      .reduce((sum, rec) => sum + Number(rec.amount || 0), 0);
    const overdueCount = filtered.filter((rec) => {
      if (rec.status === 'Collected') return false;
      const dpd = computeDaysPastDue(rec.metadata?.dueDate);
      const liveAgingSummary = liveDpdPreview ? (
    <div className="cc-live-preview" role="status" aria-live="polite">
      <span>Live Aging Assessment:</span>
      <span className="dept-inline-pill" data-tone={liveDpdPreview.badge.tone}>
        {liveDpdPreview.badge.label}
      </span>
      <span className="dept-inline-pill" data-tone="info">
        {liveDpdPreview.bucket}
      </span>
      {liveDpdPreview.isDifferentStage && !manualStageOverride && (
        <span className="dept-inline-pill" data-tone="warning">
          Auto-routes to: {liveDpdPreview.recommendedStage}
        </span>
      )}
      {isSplitPaymentPlan(creditTerm) && Number(amount || 0) > 0 && (() => {
        const split = computeTwoGivesSplit(amount);
        return (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% DP: {formatPhp(split.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% Upon Delivery: {formatPhp(split.afterDelivery)}
            </span>
          </div>
        );
      })()}
    </div>
  ) : null;

  function renderStageFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="colClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="colClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Eastside Builders & Dev Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTitle">{config.titleLabel} *</label>
          <input
            id="colTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colRef">Reference / Invoice #</label>
          <input
            id="colRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colAmount">Amount Due (PHP) *</label>
          <input
            id="colAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colLimit">Credit Limit (PHP)</label>
          <input
            id="colLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTerm">Payment Plan / Settlement Method</label>
          <select
            id="colTerm"
            value={creditTerm}
            onChange={(e) => setCreditTerm(e.target.value)}
          >
            {config.creditTermOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="colDueDate">Invoice Due Date *</label>
          <input
            id="colDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby="colDueDateHint"
            required
          />
          <span id="colDueDateHint" className="cc-field-hint">
            Days Past Due and Aging Bucket calculate automatically.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="colLastFollowUp">Last Follow-Up Date</label>
          <input
            id="colLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colStatus">Collection Status</label>
          <select
            id="colStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses
              .filter((st) => st !== 'Void')
              .map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
          </select>
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="colNotes">Follow-Up / Escalation Notes</label>
          <input
            id="colNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="SOA sent date, promised payment date, demand letter #, or agency reference..."
          />
        </div>

        {editingId && (
          <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
            <label className="cc-override-toggle">
              <input
                type="checkbox"
                checked={manualStageOverride}
                onChange={(e) => setManualStageOverride(e.target.checked)}
              />
              <span>
                <strong>Manual Stage Lock</strong> — keep this account in{' '}
                <em>{divisionTitle}</em> and skip automatic DPD stage routing
              </span>
            </label>
          </div>
        )}
      </div>
    );
  }

  return (dpd !== null && dpd > 0) || rec.status === 'Overdue';
    }).length;
    return { totalAmount, openAmount, overdueCount };
  }, [filtered]);

  const paymentPreview = useMemo(() => {
    if (!paymentRecord) return null;
    const currentBalance = Math.max(0, Number(paymentRecord.amount || 0));
    const entered = Math.max(0, Number(paymentAmount || 0));
    const applied = Math.min(currentBalance, entered);
    const remaining = Math.max(
      0,
      Number((currentBalance - applied).toFixed(2))
    );
    const nextStatus =
      applied <= 0
        ? paymentRecord.status
        : remaining === 0
          ? 'Collected'
          : 'Partial Paid';
    return { currentBalance, entered, applied, remaining, nextStatus };
  }, [paymentRecord, paymentAmount]);

  function clearAllFilters() {
    setSearch('');
    setStatusFilter('all');
    setPaymentPlanFilter('all');
    setQuickChip(searchParams.get('filter') === 'overdue' ? 'overdue' : 'all');
    setManualStageOverride(false);
  }

  function resetForm(closeDrawer = false) {
    setEditingId(null);
    setClientName('');
    setTitle('');
    setReferenceNo('');
    setAmount('');
    setCreditLimit('');
    setCreditTerm(config.creditTermOptions[0]);
    setDueDate('');
    setLastFollowUp(new Date().toISOString().slice(0, 10));
    setStatus(config.statuses[0]);
    setNotes('');
    setManualStageOverride(false);
    if (closeDrawer) setIsFormOpen(false);
  }

  function handleOpenNewForm() {
    if (isFormOpen && !editingId) {
      setIsFormOpen(false);
      return;
    }
    resetForm(false);
    setIsFormOpen(true);
  }

  function handleStartEdit(rec) {
    setConfirmDeleteId(null);
    setEditingId(rec.id);
    setClientName(rec.metadata?.clientName || rec.metadata?.customerName || '');
    setTitle(rec.title || '');
    setReferenceNo(rec.referenceNo || '');
    setAmount(rec.amount !== undefined ? String(rec.amount) : '');
    setCreditLimit(
      rec.metadata?.creditLimit !== undefined
        ? String(rec.metadata.creditLimit)
        : ''
    );
    setCreditTerm(
      normalizeCollectionPaymentPlan(
        rec.metadata?.creditTerm ||
          rec.metadata?.creditTerms ||
          config.creditTermOptions[0]
      )
    );
    setDueDate(rec.metadata?.dueDate || '');
    setLastFollowUp(
      rec.metadata?.lastFollowUp || new Date().toISOString().slice(0, 10)
    );
    setStatus(rec.status || config.statuses[0]);
    setNotes(rec.notes || '');
    setManualStageOverride(Boolean(rec.metadata?.manualStageOverride));
    setIsFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!clientName.trim() || !title.trim() || saving) return;

    setSaving(true);
    try {
      const amountNum = Math.max(0, Number(amount || 0));
      const limitNum = Math.max(0, Number(creditLimit || amountNum));
      const today = new Date().toISOString().slice(0, 10);
      const dpd = computeDaysPastDue(dueDate);
      const agingBucket = getAgingBucketFromDpd(dpd);
      const shouldAutoRoute = !manualStageOverride && status !== 'Collected' && dpd !== null;
      const targetDivision = shouldAutoRoute
        ? getTargetCollectionStageForDpd(dpd)
        : divisionTitle;
      const resolvedStatus =
        shouldAutoRoute &&
        dpd > 0 &&
        (status === 'Pending' || status === 'Follow-Up Sent')
          ? 'Overdue'
          : status;

      const existingRecord = editingId
        ? records.find((item) => item.id === editingId)
        : null;

      const payload = {
        division: targetDivision,
        title: title.trim(),
        category: agingBucket,
        referenceNo:
          referenceNo.trim() ||
          `${config.referencePrefix}-${String(Date.now()).slice(-6)}`,
        amount: amountNum,
        status: resolvedStatus,
        recordDate: lastFollowUp || today,
        notes: notes.trim(),
        metadata: {
          ...(existingRecord?.metadata || {}),
          clientName: clientName.trim(),
          creditLimit: limitNum,
          utilizedAmount: amountNum,
          creditTerm,
          dueDate: dueDate || '',
          lastFollowUp: lastFollowUp || today,
          manualStageOverride: Boolean(manualStageOverride),
        },
      };

      if (editingId) {
        const updated = await updateDepartmentRecord(
          'credit-collection',
          editingId,
          payload
        );
        if (updated) {
          if (targetDivision !== divisionTitle) {
            setRecords((prev) => prev.filter((item) => item.id !== editingId));
            setSyncNotice({
              tone: 'info',
              message: `Updated ${payload.metadata.clientName} and auto-routed to ${targetDivision} (${dpd > 0 ? `${dpd}d past due` : 'pre-due'}).`,
              linkTo: COLLECTION_STAGE_PATHS[targetDivision],
              linkLabel: `Open ${targetDivision} →`,
            });
          } else {
            setRecords((prev) =>
              prev.map((item) => (item.id === editingId ? updated : item))
            );
            setSyncNotice({
              tone: 'success',
              message: `Updated ${payload.metadata.clientName} (${payload.referenceNo}).`,
            });
          }
        }
      } else {
        const created = await createDepartmentRecord(
          'credit-collection',
          payload
        );
        if (targetDivision !== divisionTitle) {
          setSyncNotice({
            tone: 'info',
            message: `Added ${payload.metadata.clientName} and auto-routed to ${targetDivision} based on due date.`,
            linkTo: COLLECTION_STAGE_PATHS[targetDivision],
            linkLabel: `Open ${targetDivision} →`,
          });
        } else {
          setRecords((prev) => [created, ...prev]);
          setSyncNotice({
            tone: 'success',
            message: `Added ${payload.metadata.clientName} (${payload.referenceNo}).`,
          });
        }
      }

      resetForm(true);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(rec, nextStatus) {
    const updated = await updateDepartmentRecord('credit-collection', rec.id, {
      status: nextStatus,
    });
    if (updated) {
      setRecords((prev) =>
        prev.map((item) => (item.id === rec.id ? updated : item))
      );
      setSyncNotice({
        tone: nextStatus === 'Collected' ? 'success' : 'info',
        message: `Status for ${rec.metadata?.clientName || rec.title} set to ${nextStatus}.`,
      });
    }
  }

  async function handleLogFollowUpToday(rec) {
    const today = new Date().toISOString().slice(0, 10);
    const nextStatus = rec.status === 'Pending' ? 'Follow-Up Sent' : rec.status;
    const updated = await updateDepartmentRecord('credit-collection', rec.id, {
      status: nextStatus,
      recordDate: today,
      metadata: {
        ...(rec.metadata || {}),
        lastFollowUp: today,
      },
    });
    if (updated) {
      setRecords((prev) =>
        prev.map((item) => (item.id === rec.id ? updated : item))
      );
      setSyncNotice({
        tone: 'success',
        message: `Logged follow-up for ${rec.metadata?.clientName || rec.title} (${today}).`,
      });
    }
  }

  async function handleConfirmDelete(rec) {
    await deleteDepartmentRecord('credit-collection', rec.id);
    if (editingId === rec.id) resetForm(true);
    setConfirmDeleteId(null);
    setRecords((prev) => prev.filter((item) => item.id !== rec.id));
    setSyncNotice({
      tone: 'warning',
      message: `Removed ${rec.metadata?.clientName || rec.title} (${rec.referenceNo || 'record'}).`,
    });
  }

  function handleOpenPaymentModal(rec) {
    setConfirmDeleteId(null);
    setPaymentRecord(rec);
    setPaymentAmount('');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentRef('');
    setPaymentMethod(
      normalizeCollectionPaymentPlan(
        rec.metadata?.creditTerm || COLLECTION_PAYMENT_PLANS[1]
      )
    );
  }

  async function handleRecordPayment(event) {
    event.preventDefault();
    if (!paymentRecord || recordingPayment) return;
    const currentBalance = Math.max(0, Number(paymentRecord.amount || 0));
    const payNum = Number(paymentAmount || 0);
    if (!Number.isFinite(payNum) || payNum <= 0) return;

    setRecordingPayment(true);
    try {
      const applied = Math.min(currentBalance, Number(payNum.toFixed(2)));
      const remaining = Math.max(
        0,
        Number((currentBalance - applied).toFixed(2))
      );
      const nextStatus = remaining === 0 ? 'Collected' : 'Partial Paid';
      const payDate = paymentDate || new Date().toISOString().slice(0, 10);
      const methodLabel = paymentMethod || 'Bank Transfer';
      const refText = paymentRef.trim() ? ` (${paymentRef.trim()})` : '';
      const trailNote =
        remaining === 0
          ? `[${payDate}] Full payment via ${methodLabel}: ${formatPhp(applied)}${refText} — Settled`
          : `[${payDate}] Partial payment via ${methodLabel}: ${formatPhp(applied)}${refText} — Bal: ${formatPhp(remaining)}`;
      const combinedNotes = paymentRecord.notes
        ? `${paymentRecord.notes} | ${trailNote}`
        : trailNote;

      const updated = await updateDepartmentRecord(
        'credit-collection',
        paymentRecord.id,
        {
          amount: remaining,
          status: nextStatus,
          recordDate: payDate,
          notes: combinedNotes,
          metadata: {
            ...(paymentRecord.metadata || {}),
            creditTerm: methodLabel,
            utilizedAmount: remaining,
            lastFollowUp: payDate,
          },
        }
      );

      if (updated) {
        setRecords((prev) =>
          prev.map((item) => (item.id === paymentRecord.id ? updated : item))
        );
        const arSync = await syncCollectionPaymentToAccountingAr({
          collectionRecord: paymentRecord,
          appliedPayment: applied,
          remainingBalance: remaining,
          payDate,
          methodLabel,
        });
        const clientLabel =
          paymentRecord.metadata?.clientName ||
          paymentRecord.metadata?.customerName ||
          paymentRecord.title;
        const arNote = arSync.synced
          ? ` Synced to Accounting AR (${arSync.arRef}).`
          : '';
        setSyncNotice({
          tone: 'success',
          message:
            remaining === 0
              ? `Recorded ${formatPhp(applied)} for ${clientLabel} — Account marked Collected.${arNote}`
              : `Recorded ${formatPhp(applied)} partial payment for ${clientLabel} (Remaining: ${formatPhp(remaining)}).${arNote}`,
        });
      }
      setPaymentRecord(null);
    } finally {
      setRecordingPayment(false);
    }
  }

  async function handleEscalateRecord(rec) {
    if (!nextStage) return;
    const today = new Date().toISOString().slice(0, 10);
    const trailNote = `[${today}] Escalated from ${divisionTitle} to ${nextStage}`;
    const combinedNotes = rec.notes ? `${rec.notes} | ${trailNote}` : trailNote;
    const nextStatus = rec.status === 'Pending' ? 'Overdue' : rec.status;

    const updated = await updateDepartmentRecord('credit-collection', rec.id, {
      division: nextStage,
      status: nextStatus,
      recordDate: today,
      notes: combinedNotes,
      metadata: {
        ...(rec.metadata || {}),
        lastFollowUp: today,
        manualStageOverride: true,
      },
    });

    if (updated) {
      if (editingId === rec.id) resetForm(true);
      setRecords((prev) => prev.filter((item) => item.id !== rec.id));
      setSyncNotice({
        tone: 'success',
        message: `Escalated ${rec.metadata?.clientName || rec.title} to ${nextStage} (Manual Stage Lock enabled).`,
        linkTo: COLLECTION_STAGE_PATHS[nextStage],
        linkLabel: `Open ${nextStage} →`,
      });
    }
  }

  async function handleResetToAutoAge(rec) {
    const today = new Date().toISOString().slice(0, 10);
    const unlockedRec = {
      ...rec,
      metadata: {
        ...(rec.metadata || {}),
        manualStageOverride: false,
      },
    };
    const aged = computeAutoAgedState(unlockedRec);
    const trailNote = `[${today}] Reset to Auto-Age (${aged.nextDivision})`;
    const combinedNotes = rec.notes ? `${rec.notes} | ${trailNote}` : trailNote;

    const updated = await updateDepartmentRecord('credit-collection', rec.id, {
      division: aged.nextDivision,
      category: aged.nextCategory,
      status: aged.nextStatus,
      notes: combinedNotes,
      metadata: unlockedRec.metadata,
    });

    if (updated) {
      if (aged.nextDivision !== divisionTitle) {
        if (editingId === rec.id) resetForm(true);
        setRecords((prev) => prev.filter((item) => item.id !== rec.id));
        setSyncNotice({
          tone: 'info',
          message: `Reset ${rec.metadata?.clientName || rec.title} to Auto-Age and moved to ${aged.nextDivision}.`,
          linkTo: COLLECTION_STAGE_PATHS[aged.nextDivision],
          linkLabel: `Open ${aged.nextDivision} →`,
        });
      } else {
        setRecords((prev) =>
          prev.map((item) => (item.id === rec.id ? updated : item))
        );
        setSyncNotice({
          tone: 'success',
          message: `Reset ${rec.metadata?.clientName || rec.title} to Auto-Age.`,
        });
      }
    }
  }

  async function handleAutoMoveByDpd() {
    if (agedOutRecords.length === 0 || movingByDpd) return;
    setMovingByDpd(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const movedIds = new Set();
      let lastTarget = null;

      for (const { rec, dpd, targetStage } of agedOutRecords) {
        const trailNote = `[${today}] Auto-moved to ${targetStage} (${dpd > 0 ? `${dpd}d past due` : 'pre-due'})`;
        const combinedNotes = rec.notes
          ? `${rec.notes} | ${trailNote}`
          : trailNote;
        const nextStatus =
          dpd > 0 && rec.status === 'Pending' ? 'Overdue' : rec.status;

        const updated = await updateDepartmentRecord(
          'credit-collection',
          rec.id,
          {
            division: targetStage,
            category: getAgingBucketFromDpd(dpd),
            status: nextStatus,
            recordDate: today,
            notes: combinedNotes,
            metadata: {
              ...(rec.metadata || {}),
              lastFollowUp: today,
            },
          }
        );

        if (updated) {
          movedIds.add(rec.id);
          lastTarget = targetStage;
        }
      }

      if (movedIds.size > 0) {
        if (editingId && movedIds.has(editingId)) resetForm(true);
        setRecords((prev) => prev.filter((item) => !movedIds.has(item.id)));
        setSyncNotice({
          tone: 'success',
          message: `Auto-moved ${movedIds.size} account${movedIds.size === 1 ? '' : 's'} to their matching aging stage${movedIds.size === 1 ? '' : 's'}.`,
          ...(lastTarget && COLLECTION_STAGE_PATHS[lastTarget]
            ? {
                linkTo: COLLECTION_STAGE_PATHS[lastTarget],
                linkLabel: `View ${lastTarget} →`,
              }
            : {}),
        });
      }
    } finally {
      setMovingByDpd(false);
    }
  }

  async function handleSyncAr() {
    setSyncing(true);
    setSyncNotice(null);
    try {
      const result = await syncOverdueArInvoices(divisionTitle, records);
      setRecords((prev) => {
        let next = prev;
        if (result.updatedRecords?.length > 0) {
          const updatedMap = new Map(
            result.updatedRecords.map((u) => [u.id, u])
          );
          next = next.map((item) => updatedMap.get(item.id) || item);
        }
        if (result.createdRecords?.length > 0) {
          const existingIds = new Set(next.map((item) => item.id));
          const fresh = result.createdRecords.filter(
            (c) => !existingIds.has(c.id)
          );
          next = [...fresh, ...next];
        }
        return next;
      });
      setSyncNotice({ tone: result.tone, message: result.message });
    } catch {
      setSyncNotice({
        tone: 'danger',
        message: 'Could not sync Accounting AR invoices. Please try again.',
      });
    } finally {
      setSyncing(false);
    }
  }

  function handleExportPdf() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    doc.setFontSize(16);
    doc.setTextColor(143, 7, 31);
    doc.text(`LGChem Credit & Collection — ${config.title}`, 14, 16);

    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      `${config.subtitle}  |  Generated: ${new Date().toLocaleString('en-PH')}`,
      14,
      22
    );

    const kpiLine = kpis.map((k) => `${k.label}: ${k.value}`).join('   |   ');
    doc.setFontSize(9.5);
    doc.setTextColor(40, 40, 40);
    doc.text(kpiLine, 14, 29);

    const rows = filtered.map((rec) => {
      const dpdBadge = getDpdBadge(rec.metadata?.dueDate, rec.status);
      return [
        rec.referenceNo || '—',
        rec.metadata?.clientName || '—',
        rec.title || '—',
        rec.category || '—',
        formatPhp(rec.amount),
        rec.metadata?.dueDate || '—',
        dpdBadge.label,
        rec.metadata?.lastFollowUp || '—',
        rec.status || '—',
      ];
    });

    autoTable(doc, {
      startY: 34,
      head: [
        [
          'Ref #',
          'Client',
          'Invoice / Account',
          'Aging Bucket',
          'Amount Due',
          'Due Date',
          'Days Past Due',
          'Last Follow-Up',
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
                '',
                '',
              ],
            ],
      headStyles: { fillColor: [210, 10, 46] },
      styles: { fontSize: 8.5, cellPadding: 2.5 },
    });

    doc.save(
      `lgchem-${config.slug}-${new Date().toISOString().slice(0, 10)}.pdf`
    );
  }

  const liveAgingSummary = liveDpdPreview ? (
    <div className="cc-live-preview" role="status" aria-live="polite">
      <span>Live Aging Assessment:</span>
      <span className="dept-inline-pill" data-tone={liveDpdPreview.badge.tone}>
        {liveDpdPreview.badge.label}
      </span>
      <span className="dept-inline-pill" data-tone="info">
        {liveDpdPreview.bucket}
      </span>
      {liveDpdPreview.isDifferentStage && !manualStageOverride && (
        <span className="dept-inline-pill" data-tone="warning">
          Auto-routes to: {liveDpdPreview.recommendedStage}
        </span>
      )}
      {isSplitPaymentPlan(creditTerm) && Number(amount || 0) > 0 && (() => {
        const split = computeTwoGivesSplit(amount);
        return (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% DP: {formatPhp(split.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% Upon Delivery: {formatPhp(split.afterDelivery)}
            </span>
          </div>
        );
      })()}
    </div>
  ) : null;

  function renderStageFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="colClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="colClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Eastside Builders & Dev Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTitle">{config.titleLabel} *</label>
          <input
            id="colTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colRef">Reference / Invoice #</label>
          <input
            id="colRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colAmount">Amount Due (PHP) *</label>
          <input
            id="colAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colLimit">Credit Limit (PHP)</label>
          <input
            id="colLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTerm">Payment Plan / Settlement Method</label>
          <select
            id="colTerm"
            value={creditTerm}
            onChange={(e) => setCreditTerm(e.target.value)}
          >
            {config.creditTermOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="colDueDate">Invoice Due Date *</label>
          <input
            id="colDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby="colDueDateHint"
            required
          />
          <span id="colDueDateHint" className="cc-field-hint">
            Days Past Due and Aging Bucket calculate automatically.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="colLastFollowUp">Last Follow-Up Date</label>
          <input
            id="colLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colStatus">Collection Status</label>
          <select
            id="colStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses
              .filter((st) => st !== 'Void')
              .map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
          </select>
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="colNotes">Follow-Up / Escalation Notes</label>
          <input
            id="colNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="SOA sent date, promised payment date, demand letter #, or agency reference..."
          />
        </div>

        {editingId && (
          <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
            <label className="cc-override-toggle">
              <input
                type="checkbox"
                checked={manualStageOverride}
                onChange={(e) => setManualStageOverride(e.target.checked)}
              />
              <span>
                <strong>Manual Stage Lock</strong> — keep this account in{' '}
                <em>{divisionTitle}</em> and skip automatic DPD stage routing
              </span>
            </label>
          </div>
        )}
      </div>
    );
  }

  return (
    <DashboardView
      portalSubtitle={`Credit & Collection Portal — ${config.title}`}
      canManageAnnouncements={false}
      showAnnouncements={false}
    >
      <div className="dept-module">
        <section className="dept-card" aria-label={`${config.title} Workflow`}>
          <nav
            className="cc-division-nav"
            aria-label="Collection stages progression"
          >
            {COLLECTION_STAGE_TABS.map((tab) => (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={({ isActive }) =>
                  `cc-division-tab${isActive ? ' active' : ''}`
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>

          <div className="dept-header">
            <h3>
              <Clock size={18} aria-hidden="true" /> {config.title}
            </h3>
            <div className="cc-header-actions">
              <button
                type="button"
                className="dept-btn"
                aria-expanded={isFormOpen}
                aria-controls="collectionStageFormPanel"
                onClick={handleOpenNewForm}
              >
                {isFormOpen && !editingId ? (
                  <>
                    <X size={14} aria-hidden="true" /> Close Form
                  </>
                ) : (
                  <>
                    <Plus size={14} aria-hidden="true" /> Add {config.entityLabel}
                  </>
                )}
              </button>
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleSyncAr}
                disabled={syncing}
              >
                <RefreshCw size={14} aria-hidden="true" />
                {syncing ? 'Syncing AR...' : 'Sync from Accounting AR'}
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

          <p className="cc-subtitle">{config.subtitle}</p>

          {syncNotice && (
            <div
              className="dept-sync-notice"
              data-tone={syncNotice.tone}
              role="status"
              aria-live="polite"
            >
              <span>
                {syncNotice.message}
                {syncNotice.linkTo && syncNotice.linkLabel && (
                  <Link to={syncNotice.linkTo} className="cc-notice-link">
                    {syncNotice.linkLabel}
                  </Link>
                )}
              </span>
              <button
                type="button"
                className="dept-sync-dismiss"
                onClick={() => setSyncNotice(null)}
                aria-label="Dismiss notification"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          )}

          {overdueSummary.count > 0 && (
            <div
              className="cc-overdue-banner"
              role="alert"
              aria-live="polite"
            >
              <div className="cc-overdue-banner-main">
                <div className="cc-overdue-banner-icon" aria-hidden="true">
                  <AlertTriangle size={20} />
                </div>
                <div className="cc-overdue-banner-copy">
                  <div className="cc-overdue-banner-title">
                    <strong>
                      Overdue Payment Alert: {overdueSummary.count}{' '}
                      {overdueSummary.count === 1 ? 'Account' : 'Accounts'} Late
                    </strong>
                    <span className="cc-overdue-banner-total cc-num">
                      {formatPhp(overdueSummary.total)} overdue balance
                    </span>
                  </div>
                  <div className="cc-overdue-company-list">
                    {overdueSummary.topAccounts.map((acc) => (
                      <span
                        key={acc.id}
                        className="cc-overdue-company-chip"
                      >
                        <span className="cc-overdue-company-name">
                          {acc.clientName}
                        </span>
                        <span className="cc-overdue-company-meta cc-num">
                          {acc.dpd > 0
                            ? `${acc.dpd} ${acc.dpd === 1 ? 'Day' : 'Days'} Late`
                            : 'Overdue'}{' '}
                          · {formatPhp(acc.amount)}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="cc-overdue-banner-actions">
                <button
                  type="button"
                  className={
                    quickChip === 'overdue'
                      ? 'dept-btn dept-btn-soft cc-overdue-cta'
                      : 'dept-btn dept-btn-danger cc-overdue-cta'
                  }
                  onClick={() =>
                    setQuickChip((prev) =>
                      prev === 'overdue' ? 'all' : 'overdue'
                    )
                  }
                >
                  {quickChip === 'overdue'
                    ? 'Show All Accounts'
                    : `View Overdue Only (${overdueSummary.count})`}
                </button>
              </div>
            </div>
          )}

          {agedOutRecords.length > 0 && (
            <div className="cc-auto-move-banner" role="status" aria-live="polite">
              <span>
                <strong>
                  {agedOutRecords.length} account
                  {agedOutRecords.length === 1 ? '' : 's'}
                </strong>{' '}
                in this list now fall outside this stage&apos;s Days Past Due
                window.
              </span>
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleAutoMoveByDpd}
                disabled={movingByDpd}
              >
                <ArrowUpRight size={14} aria-hidden="true" />
                {movingByDpd
                  ? 'Moving...'
                  : `Auto-Move by DPD (${agedOutRecords.length})`}
              </button>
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
                <strong className="cc-num">{kpi.value}</strong>
              </div>
            ))}
          </div>

          {isFormOpen && !editingId && (
            <div
              ref={formPanelRef}
              id="collectionStageFormPanel"
              className="cc-form-panel"
            >
              <div className="cc-form-panel-header">
                <h4>New {config.entityLabel}</h4>
                <button
                  type="button"
                  className="dept-btn dept-btn-soft"
                  onClick={() => resetForm(true)}
                  aria-label="Close form"
                >
                  <X size={14} aria-hidden="true" /> Cancel
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                {renderStageFormFields()}
                {liveAgingSummary}

                <div className="cc-form-actions">
                  <button type="submit" className="dept-btn" disabled={saving}>
                    <Plus size={14} aria-hidden="true" />{' '}
                    {saving ? 'Saving...' : `Add ${config.entityLabel}`}
                  </button>
                  <button
                    type="button"
                    className="dept-btn dept-btn-soft"
                    onClick={() => resetForm(true)}
                  >
                    <X size={14} aria-hidden="true" /> Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="cc-chip-bar">
            <div
              className="cc-chips"
              role="group"
              aria-label="Quick collection filters"
            >
              {[
                { key: 'all', label: 'All Accounts', count: chipCounts.all },
                { key: 'overdue', label: 'Overdue', count: chipCounts.overdue },
                {
                  key: 'followup',
                  label: 'Needs Follow-Up',
                  count: chipCounts.needsFollowUp,
                },
                {
                  key: 'partial',
                  label: 'Partial Paid',
                  count: chipCounts.partial,
                },
                {
                  key: 'collected',
                  label: 'Collected',
                  count: chipCounts.collected,
                },
              ].map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className="cc-chip"
                  aria-pressed={quickChip === chip.key}
                  onClick={() => setQuickChip(chip.key)}
                >
                  {chip.label}
                  <span className="cc-chip-count">{chip.count}</span>
                </button>
              ))}
            </div>

            <div className="cc-results-meta" role="status" aria-live="polite">
              <span>
                Showing <strong>{filtered.length}</strong> of{' '}
                <strong>{records.length}</strong>
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="cc-clear-link"
                  onClick={clearAllFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="dept-toolbar cc-filter-bar">
            <input
              type="search"
              aria-label="Search collection accounts"
              placeholder="Search client, invoice, reference, aging bucket, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter by collection status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              {config.statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by payment plan"
              value={paymentPlanFilter}
              onChange={(e) => setPaymentPlanFilter(e.target.value)}
            >
              <option value="all">All Payment Plans</option>
              {COLLECTION_PAYMENT_PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort collection accounts"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="dpd-desc">Sort: Most Days Past Due</option>
              <option value="amount-desc">Sort: Highest Amount Due</option>
              <option value="due-asc">Sort: Soonest Due Date</option>
              <option value="recent">Sort: Most Recent</option>
            </select>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => exportCollectionCsv(config.slug, filtered)}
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

          <div className="dept-table-wrap cc-table-scroll">
            <table className="dept-table">
              <caption className="cc-sr-only">
                {config.title} collection accounts and aging schedule
              </caption>
              <thead>
                <tr>
                  <th scope="col">Ref #</th>
                  <th scope="col">Client &amp; Invoice</th>
                  <th scope="col">Due &amp; Follow-Up</th>
                  <th scope="col">Aging / DPD</th>
                  <th scope="col">Amount Due</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="dept-empty">
                      No matching {config.entityLabel.toLowerCase()}s found.{' '}
                      {hasActiveFilters && (
                        <button
                          type="button"
                          className="cc-clear-link"
                          onClick={clearAllFilters}
                        >
                          Reset filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => {
                    const dpdBadge = getDpdBadge(
                      rec.metadata?.dueDate,
                      rec.status,
                      rec.metadata
                    );
                    const dpdVal = computeDaysPastDue(rec.metadata?.dueDate);
                    const bucket =
                      rec.category || getAgingBucketFromDpd(dpdVal);
                    const isVoidRow =
                      rec.status === 'Void' ||
                      Boolean(rec.metadata?.cancelledAt);
                    const isOverdueRow =
                      !isInactiveCollectionRecord(rec) &&
                      ((dpdVal !== null && dpdVal > 0) ||
                        rec.status === 'Overdue');
                    const priority =
                      isVoidRow
                        ? undefined
                        : rec.status === 'Collected'
                          ? 'success'
                          : isOverdueRow || dpdBadge.tone === 'danger'
                            ? 'danger'
                            : dpdBadge.tone === 'warning'
                              ? 'warning'
                              : undefined;

                    const liveAgingSummary = liveDpdPreview ? (
    <div className="cc-live-preview" role="status" aria-live="polite">
      <span>Live Aging Assessment:</span>
      <span className="dept-inline-pill" data-tone={liveDpdPreview.badge.tone}>
        {liveDpdPreview.badge.label}
      </span>
      <span className="dept-inline-pill" data-tone="info">
        {liveDpdPreview.bucket}
      </span>
      {liveDpdPreview.isDifferentStage && !manualStageOverride && (
        <span className="dept-inline-pill" data-tone="warning">
          Auto-routes to: {liveDpdPreview.recommendedStage}
        </span>
      )}
      {isSplitPaymentPlan(creditTerm) && Number(amount || 0) > 0 && (() => {
        const split = computeTwoGivesSplit(amount);
        return (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% DP: {formatPhp(split.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% Upon Delivery: {formatPhp(split.afterDelivery)}
            </span>
          </div>
        );
      })()}
    </div>
  ) : null;

  function renderStageFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="colClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="colClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Eastside Builders & Dev Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTitle">{config.titleLabel} *</label>
          <input
            id="colTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colRef">Reference / Invoice #</label>
          <input
            id="colRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colAmount">Amount Due (PHP) *</label>
          <input
            id="colAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colLimit">Credit Limit (PHP)</label>
          <input
            id="colLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colTerm">Payment Plan / Settlement Method</label>
          <select
            id="colTerm"
            value={creditTerm}
            onChange={(e) => setCreditTerm(e.target.value)}
          >
            {config.creditTermOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="colDueDate">Invoice Due Date *</label>
          <input
            id="colDueDate"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby="colDueDateHint"
            required
          />
          <span id="colDueDateHint" className="cc-field-hint">
            Days Past Due and Aging Bucket calculate automatically.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="colLastFollowUp">Last Follow-Up Date</label>
          <input
            id="colLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="colStatus">Collection Status</label>
          <select
            id="colStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses
              .filter((st) => st !== 'Void')
              .map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
          </select>
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="colNotes">Follow-Up / Escalation Notes</label>
          <input
            id="colNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="SOA sent date, promised payment date, demand letter #, or agency reference..."
          />
        </div>

        {editingId && (
          <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
            <label className="cc-override-toggle">
              <input
                type="checkbox"
                checked={manualStageOverride}
                onChange={(e) => setManualStageOverride(e.target.checked)}
              />
              <span>
                <strong>Manual Stage Lock</strong> — keep this account in{' '}
                <em>{divisionTitle}</em> and skip automatic DPD stage routing
              </span>
            </label>
          </div>
        )}
      </div>
    );
  }

  return (
                      <tr
                        key={rec.id}
                        className={`cc-row-priority${isOverdueRow ? ' cc-row-overdue' : ''}`}
                        data-priority={priority}
                        data-overdue={isOverdueRow ? 'true' : undefined}
                      >
                        <td className="cc-num">{rec.referenceNo || '—'}</td>
                        <td>
                          <strong>
                            {rec.metadata?.clientName ||
                              rec.metadata?.customerName ||
                              rec.title}
                          </strong>
                          <div className="cc-row-notes">{rec.title}</div>
                          {rec.notes && (
                            <div className="cc-row-notes">{rec.notes}</div>
                          )}
                        </td>
                        <td>
                          <div className="cc-meta-stack">
                            <span>
                              <strong>Due:</strong>{' '}
                              {rec.metadata?.dueDate || '—'}
                            </span>
                            <span>
                              <strong>Last Follow-Up:</strong>{' '}
                              {rec.metadata?.lastFollowUp ||
                                rec.recordDate ||
                                '—'}
                            </span>
                            <span>
                              <strong>Plan:</strong>{' '}
                              <span className="cc-plan-pill">
                                {normalizeCollectionPaymentPlan(
                                  rec.metadata?.creditTerm ||
                                    rec.metadata?.creditTerms
                                )}
                              </span>
                            </span>
                            {isSplitPaymentPlan(rec.metadata?.creditTerm) &&
                              Number(rec.amount || 0) > 0 &&
                              (() => {
                                const split = computeTwoGivesSplit(rec.amount);
                                return (
                                  <div className="cc-row-split">
                                    <span className="cc-row-split-item cc-num">
                                      <strong>50% DP:</strong>{' '}
                                      {formatPhp(split.uponOrder)}
                                    </span>
                                    <span className="cc-row-split-item cc-num">
                                      <strong>50% Delivery:</strong>{' '}
                                      {formatPhp(split.afterDelivery)}
                                    </span>
                                  </div>
                                );
                              })()}
                          </div>
                        </td>
                        <td>
                          <div className="dept-inline-pills">
                            {isOverdueRow ? (
                              <span className="cc-overdue-callout cc-num">
                                <AlertTriangle size={12} aria-hidden="true" />
                                OVERDUE —{' '}
                                {dpdVal !== null && dpdVal > 0
                                  ? `${dpdVal} ${dpdVal === 1 ? 'Day' : 'Days'} Late`
                                  : 'Action Required'}
                              </span>
                            ) : (
                              <span
                                className="dept-inline-pill cc-num"
                                data-tone={dpdBadge.tone}
                              >
                                {dpdBadge.label}
                              </span>
                            )}
                            <span className="dept-inline-pill" data-tone="info">
                              {bucket}
                            </span>
                            {rec.metadata?.manualStageOverride && (
                              <span
                                className="cc-override-badge"
                                title="Manual stage override active — excluded from automatic DPD routing"
                              >
                                <Lock size={11} aria-hidden="true" /> Manual
                                Stage
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="cc-num">{formatPhp(rec.amount)}</td>
                        <td>
                          {isVoidRow ? (
                            <span
                              className="dept-inline-pill"
                              data-tone="neutral"
                              title={
                                rec.metadata?.cancelReason
                                  ? `Voided: ${rec.metadata.cancelReason}`
                                  : 'Voided via Sales cancellation or Accounting AR'
                              }
                            >
                              Void
                            </span>
                          ) : (
                            <select
                              className="dept-status-select"
                              data-tone={
                                config.statusTones[rec.status] || 'neutral'
                              }
                              aria-label={`Status for ${rec.metadata?.clientName || rec.metadata?.customerName || rec.title}`}
                              value={rec.status}
                              onChange={(e) =>
                                handleStatusChange(rec, e.target.value)
                              }
                            >
                              {config.statuses
                                .filter((st) => st !== 'Void')
                                .map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                            </select>
                          )}
                        </td>
                        <td>
                          <div className="cc-action-group">
                            {confirmDeleteId === rec.id ? (
                              <div className="cc-confirm-delete">
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-danger cc-action-btn"
                                  onClick={() => handleConfirmDelete(rec)}
                                >
                                  <Check size={13} aria-hidden="true" /> Confirm
                                </button>
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-soft cc-action-btn"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                {!isInactiveCollectionRecord(rec) &&
                                  Number(rec.amount || 0) > 0 && (
                                    <button
                                      type="button"
                                      className="dept-btn dept-btn-soft cc-action-btn"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        handleOpenPaymentModal(rec);
                                      }}
                                    >
                                      <Banknote size={14} aria-hidden="true" />{' '}
                                      Pay
                                    </button>
                                  )}

                                <div className="cc-menu-wrap">
                                  <button
                                    type="button"
                                    className="dept-btn dept-btn-soft cc-action-btn"
                                    aria-haspopup="menu"
                                    aria-expanded={openMenuId === rec.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenMenuId((prev) =>
                                        prev === rec.id ? null : rec.id
                                      );
                                    }}
                                  >
                                    Actions{' '}
                                    <ChevronDown
                                      size={13}
                                      aria-hidden="true"
                                    />
                                  </button>

                                  {openMenuId === rec.id && (
                                    <div
                                      className="cc-action-menu"
                                      role="menu"
                                      aria-label={`Actions for ${rec.metadata?.clientName || rec.title}`}
                                    >
                                      <button
                                        type="button"
                                        role="menuitem"
                                        className="cc-menu-item"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          handleLogFollowUpToday(rec);
                                        }}
                                      >
                                        <PhoneCall
                                          size={14}
                                          aria-hidden="true"
                                        />{' '}
                                        Log Follow-Up Today
                                      </button>

                                        {nextStage &&
                                        rec.status !== 'Collected' && (
                                          <button
                                            type="button"
                                            role="menuitem"
                                            className="cc-menu-item"
                                            onClick={() => {
                                              setOpenMenuId(null);
                                              handleEscalateRecord(rec);
                                            }}
                                          >
                                            <ArrowUpRight
                                              size={14}
                                              aria-hidden="true"
                                            />{' '}
                                            Escalate to Next Stage
                                          </button>
                                        )}

                                      {rec.metadata?.manualStageOverride && (
                                        <button
                                          type="button"
                                          role="menuitem"
                                          className="cc-menu-item"
                                          onClick={() => {
                                            setOpenMenuId(null);
                                            handleResetToAutoAge(rec);
                                          }}
                                        >
                                          <RotateCcw
                                            size={14}
                                            aria-hidden="true"
                                          />{' '}
                                          Reset to Auto-Age
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        role="menuitem"
                                        className="cc-menu-item"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          handleStartEdit(rec);
                                        }}
                                      >
                                        <Edit3 size={14} aria-hidden="true" />{' '}
                                        Edit Account
                                      </button>

                                      <div
                                        className="cc-menu-divider"
                                        role="separator"
                                      />

                                      <button
                                        type="button"
                                        role="menuitem"
                                        className="cc-menu-item"
                                        data-tone="danger"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setConfirmDeleteId(rec.id);
                                        }}
                                      >
                                        <Trash2 size={14} aria-hidden="true" />{' '}
                                        Delete Account
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filtered.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={7}>
                      <div className="cc-tfoot-bar">
                        <span>
                          Filtered Total ({filtered.length} account
                          {filtered.length === 1 ? '' : 's'})
                        </span>
                        <div className="cc-tfoot-metrics">
                          <span
                            className="dept-inline-pill cc-num"
                            data-tone={
                              filteredSummary.overdueCount > 0
                                ? 'danger'
                                : 'success'
                            }
                          >
                            {filteredSummary.overdueCount} Overdue
                          </span>
                          <span className="cc-tfoot-metric">
                            Open Due:{' '}
                            <strong className="cc-num">
                              {formatPhp(filteredSummary.openAmount)}
                            </strong>
                          </span>
                          <span className="cc-tfoot-metric">
                            Total Listed:{' '}
                            <strong className="cc-num">
                              {formatPhp(filteredSummary.totalAmount)}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>
      </div>

      {paymentRecord && paymentPreview && (
        <div
          className="cc-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPaymentRecord(null);
          }}
        >
          <div
            className="cc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ccPaymentModalTitle"
          >
            <div className="cc-modal-header">
              <h4 id="ccPaymentModalTitle">
                <Banknote size={18} aria-hidden="true" /> Record Payment
              </h4>
              <button
                type="button"
                className="dept-btn dept-btn-soft cc-icon-btn"
                onClick={() => setPaymentRecord(null)}
                aria-label="Close payment modal"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="cc-modal-summary">
              <span>
                <strong>Client:</strong>{' '}
                {paymentRecord.metadata?.clientName || paymentRecord.title}
              </span>
              <span>
                <strong>Ref #:</strong> {paymentRecord.referenceNo || '—'}
              </span>
              <span>
                <strong>Current Balance Due:</strong>{' '}
                <strong style={{ color: 'var(--color-primary-dark)' }}>
                  {formatPhp(paymentPreview.currentBalance)}
                </strong>
              </span>
              {isSplitPaymentPlan(paymentMethod) &&
                paymentPreview.currentBalance > 0 &&
                (() => {
                  const split = computeTwoGivesSplit(
                    paymentPreview.currentBalance
                  );
                  return (
                    <span className="cc-num">
                      <strong>50/50 Split:</strong> 50% DP{' '}
                      {formatPhp(split.uponOrder)} · 50% Upon Delivery{' '}
                      {formatPhp(split.afterDelivery)}
                    </span>
                  );
                })()}
            </div>

            <form onSubmit={handleRecordPayment}>
              <div className="cc-modal-fields">
                <div className="dept-field">
                  <label htmlFor="ccPayMethod">
                    Payment Plan / Settlement Method *
                  </label>
                  <select
                    id="ccPayMethod"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    required
                  >
                    {COLLECTION_PAYMENT_PLANS.map((plan) => (
                      <option key={plan} value={plan}>
                        {plan}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dept-field">
                  <label htmlFor="ccPayAmount">Payment Amount (PHP) *</label>
                  <input
                    ref={paymentInputRef}
                    id="ccPayAmount"
                    type="number"
                    min="0.01"
                    max={paymentPreview.currentBalance}
                    step="0.01"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0.00"
                    required
                  />
                  <div className="cc-preset-row">
                    {[
                      { label: '25%', factor: 0.25 },
                      { label: '50%', factor: 0.5 },
                      { label: 'Full Balance', factor: 1 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        className="cc-inline-action"
                        onClick={() =>
                          setPaymentAmount(
                            (
                              paymentPreview.currentBalance * preset.factor
                            ).toFixed(2)
                          )
                        }
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dept-field">
                  <label htmlFor="ccPayDate">Payment Date *</label>
                  <input
                    id="ccPayDate"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    required
                  />
                </div>

                <div className="dept-field">
                  <label htmlFor="ccPayRef">
                    OR # / Payment Method (Optional)
                  </label>
                  <input
                    id="ccPayRef"
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. OR-2026-0412 — Bank Transfer"
                  />
                </div>
              </div>

              {paymentAmount !== '' && (
                <div
                  className="cc-live-preview"
                  role="status"
                  aria-live="polite"
                >
                  <span>
                    Remaining Balance:{' '}
                    <strong>{formatPhp(paymentPreview.remaining)}</strong>
                  </span>
                  <span
                    className="dept-inline-pill"
                    data-tone={
                      paymentPreview.nextStatus === 'Collected'
                        ? 'success'
                        : 'info'
                    }
                  >
                    New Status: {paymentPreview.nextStatus}
                  </span>
                </div>
              )}

              <div className="cc-modal-actions">
                <button
                  type="button"
                  className="dept-btn dept-btn-soft"
                  onClick={() => setPaymentRecord(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="dept-btn"
                  disabled={recordingPayment}
                >
                  <Check size={14} aria-hidden="true" />{' '}
                  {recordingPayment ? 'Applying...' : 'Apply Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <DepartmentEditModal
        isOpen={Boolean(editingId)}
        title={`Edit ${config.entityLabel}`}
        referenceNo={referenceNo || editingId}
        onClose={() => resetForm(true)}
        onSubmit={handleSubmit}
        saving={saving}
        saveLabel="Save Changes"
        savingLabel="Updating..."
        summary={liveAgingSummary}
      >
        {renderStageFormFields()}
      </DepartmentEditModal>
    </DashboardView>
  );
}
