import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Check,
  CreditCard,
  Download,
  Edit3,
  FileText,
  Plug,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { DepartmentEditModal } from '@/components/departments/department-edit-modal';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import {
  BUSINESS_CREDIT_CONFIG,
  INSTALLMENT_MAX_DAYS,
  RISK_RATINGS,
  RISK_TONES,
  computeTwoGivesSplit,
  computeUtilizationPercent,
  formatPhp,
  getInstallmentMaxDueDate,
  getSuggestedRiskRating,
  getUtilizationTone,
  isInstallmentTermDivision,
  validateInstallmentMaxDays,
} from '@/config/credit-collection-config';
import {
  createDepartmentRecord,
  deleteDepartmentRecord,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/credit-collection.css';

const BUSINESS_CREDIT_TABS = [
  {
    label: 'Installment & Term',
    path: '/credit-collection/business-credit/installment-term-credit',
  },
  {
    label: 'Revolving & Open',
    path: '/credit-collection/business-credit/revolving-open-credit',
  },
  {
    label: 'Trade & Commercial',
    path: '/credit-collection/business-credit/trade-commercial-credit',
  },
];

function exportBusinessCreditCsv(slug, records) {
  const headers = [
    'Reference #',
    'Client Name',
    'Facility / Account',
    'Division',
    'Credit Term',
    'Credit Limit (PHP)',
    'Utilized Amount (PHP)',
    'Available Credit (PHP)',
    'Utilization (%)',
    'Risk Rating',
    'Status',
    'Due Date',
    'Last Follow-Up',
    'Notes',
  ];

  const esc = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = records.map((rec) => {
    const limit = Number(rec.metadata?.creditLimit || 0);
    const utilized = Number(rec.metadata?.utilizedAmount ?? rec.amount ?? 0);
    const available = limit - utilized;
    const utilPct = computeUtilizationPercent(limit, utilized);

    return [
      rec.referenceNo || '',
      rec.metadata?.clientName || '',
      rec.title || '',
      rec.division || '',
      rec.metadata?.creditTerm || '',
      limit.toFixed(2),
      utilized.toFixed(2),
      available.toFixed(2),
      utilPct.toFixed(1),
      rec.category || '',
      rec.status || '',
      rec.metadata?.dueDate || '',
      rec.metadata?.lastFollowUp || '',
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

export function BusinessCreditPage({ divisionTitle }) {
  const config =
    BUSINESS_CREDIT_CONFIG[divisionTitle] ||
    BUSINESS_CREDIT_CONFIG['Installment & Term Credit'];

  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [utilChip, setUtilChip] = useState('all');
  const [sortBy, setSortBy] = useState('util-desc');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  // Core + locked metadata fields (docs/technical/api-contract.md)
  const [clientName, setClientName] = useState('');
  const [title, setTitle] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [creditTerm, setCreditTerm] = useState(config.creditTermOptions[0]);
  const [creditLimit, setCreditLimit] = useState('');
  const [utilizedAmount, setUtilizedAmount] = useState('');
  const [riskRating, setRiskRating] = useState(RISK_RATINGS[0]);
  const [riskManuallySet, setRiskManuallySet] = useState(false);
  const [status, setStatus] = useState(config.statuses[0]);
  const [dueDate, setDueDate] = useState('');
  const [lastFollowUp, setLastFollowUp] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');

  const seededDivisionsRef = useRef(new Set());
  const formPanelRef = useRef(null);
  const clientInputRef = useRef(null);

  useEffect(() => {
    setIsFormOpen(false);
    setEditingId(null);
    setConfirmDeleteId(null);
    setNotice(null);
    setSearch('');
    setStatusFilter('all');
    setRiskFilter('all');
    setUtilChip('all');
    setClientName('');
    setTitle('');
    setReferenceNo('');
    setCreditTerm(config.creditTermOptions[0]);
    setCreditLimit('');
    setUtilizedAmount('');
    setRiskRating(RISK_RATINGS[0]);
    setRiskManuallySet(false);
    setStatus(config.statuses[0]);
    setDueDate('');
    setLastFollowUp(new Date().toISOString().slice(0, 10));
    setNotes('');
  }, [divisionTitle, config]);

  useEffect(() => {
    function refreshDivisionRecords() {
      listDepartmentRecords('credit-collection', divisionTitle)
        .then((data) => {
          if (Array.isArray(data)) setRecords(data);
        })
        .catch(() => {
          // Ignore background refresh errors
        });
    }

    function handleStorageSync(event) {
      if (!event.key || event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        refreshDivisionRecords();
      }
    }

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', refreshDivisionRecords);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', refreshDivisionRecords);
    };
  }, [divisionTitle]);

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
    const liveAssessmentSummary =
    creditLimit !== '' || utilizedAmount !== '' ? (
      <div className="cc-live-preview" role="status" aria-live="polite">
        <span>
          Live Assessment: <strong>{formatPhp(livePreview.utilized)}</strong> of{' '}
          <strong>{formatPhp(livePreview.limit)}</strong>
        </span>
        <span className="dept-inline-pill" data-tone={livePreview.tone}>
          Utilization: {livePreview.utilPct.toFixed(1)}%
          {livePreview.utilPct > 100
            ? ' (Over Limit)'
            : livePreview.utilPct > 85
              ? ' (Near Limit)'
              : ''}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.available < 0 ? 'danger' : 'info'}
        >
          {livePreview.available < 0
            ? `Excess: ${formatPhp(Math.abs(livePreview.available))}`
            : `Available: ${formatPhp(livePreview.available)}`}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.suggestedTone}
        >
          Suggested Risk: {livePreview.suggestedRisk}
        </span>
        {livePreview.hasUnderRatedRisk && (
          <button
            type="button"
            className="cc-inline-action"
            onClick={() => {
              setRiskRating(livePreview.suggestedRisk);
              setRiskManuallySet(false);
            }}
          >
            Apply {livePreview.suggestedRisk}
          </button>
        )}
        {isInstallmentTerm && (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% Upon Order: {formatPhp(liveTwoGivesSplit.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% After Delivery: {formatPhp(liveTwoGivesSplit.afterDelivery)}
            </span>
            {!installmentDateCheck.valid && (
              <span className="dept-inline-pill" data-tone="danger">
                Exceeds {INSTALLMENT_MAX_DAYS}-Day Max ({installmentDateCheck.daysSpan}d)
              </span>
            )}
          </div>
        )}
      </div>
    ) : null;

  function renderFacilityFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="ccClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="ccClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Summit Industrial Park Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTitle">{config.titleLabel} *</label>
          <input
            id="ccTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRef">Reference #</label>
          <input
            id="ccRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTerm">Credit Term</label>
          <select
            id="ccTerm"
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
          <label htmlFor="ccLimit">Credit Limit (PHP) *</label>
          <input
            id="ccLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="0.00"
            aria-describedby="ccLimitHint"
            required
          />
          <span id="ccLimitHint" className="cc-field-hint">
            Amber warning triggers above 85%; red alert above 100%.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccUtilized">Utilized Amount (PHP) *</label>
          <input
            id="ccUtilized"
            type="number"
            min="0"
            step="0.01"
            value={utilizedAmount}
            onChange={(e) => setUtilizedAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRisk">Risk Rating</label>
          <select
            id="ccRisk"
            value={riskRating}
            onChange={(e) => {
              setRiskRating(e.target.value);
              setRiskManuallySet(true);
            }}
            aria-describedby="ccRiskHint"
          >
            {RISK_RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
          <span id="ccRiskHint" className="cc-field-hint">
            Auto-suggested from utilization % (override anytime).
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccStatus">Account Status</label>
          <select
            id="ccStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="ccDueDate">Due / Maturity Date</label>
          <input
            id="ccDueDate"
            type="date"
            max={maxInstallmentDueDate}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby={isInstallmentTerm ? 'ccDueDateHint' : undefined}
          />
          {isInstallmentTerm && (
            <span
              id="ccDueDateHint"
              className={`cc-field-hint${!installmentDateCheck.valid ? ' cc-field-hint-danger' : ''}`}
            >
              {!installmentDateCheck.valid
                ? `Exceeds ${INSTALLMENT_MAX_DAYS}-day max window (must be on or before ${installmentDateCheck.maxDate}).`
                : `2-Gives 50/50 policy: max ${INSTALLMENT_MAX_DAYS} days (1 month) from review/order date (up to ${maxInstallmentDueDate}).`}
            </span>
          )}
        </div>

        <div className="dept-field">
          <label htmlFor="ccLastFollowUp">Last Credit Review</label>
          <input
            id="ccLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="ccNotes">Credit Analyst Notes</label>
          <input
            id="ccNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Collateral remarks, PDC schedule, or credit hold notes..."
          />
        </div>
      </div>
    );
  }

  return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFormOpen, editingId]);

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
        setRecords(list);
      })
      .catch(() => {
        if (active) setRecords([]);
      });

    const liveAssessmentSummary =
    creditLimit !== '' || utilizedAmount !== '' ? (
      <div className="cc-live-preview" role="status" aria-live="polite">
        <span>
          Live Assessment: <strong>{formatPhp(livePreview.utilized)}</strong> of{' '}
          <strong>{formatPhp(livePreview.limit)}</strong>
        </span>
        <span className="dept-inline-pill" data-tone={livePreview.tone}>
          Utilization: {livePreview.utilPct.toFixed(1)}%
          {livePreview.utilPct > 100
            ? ' (Over Limit)'
            : livePreview.utilPct > 85
              ? ' (Near Limit)'
              : ''}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.available < 0 ? 'danger' : 'info'}
        >
          {livePreview.available < 0
            ? `Excess: ${formatPhp(Math.abs(livePreview.available))}`
            : `Available: ${formatPhp(livePreview.available)}`}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.suggestedTone}
        >
          Suggested Risk: {livePreview.suggestedRisk}
        </span>
        {livePreview.hasUnderRatedRisk && (
          <button
            type="button"
            className="cc-inline-action"
            onClick={() => {
              setRiskRating(livePreview.suggestedRisk);
              setRiskManuallySet(false);
            }}
          >
            Apply {livePreview.suggestedRisk}
          </button>
        )}
        {isInstallmentTerm && (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% Upon Order: {formatPhp(liveTwoGivesSplit.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% After Delivery: {formatPhp(liveTwoGivesSplit.afterDelivery)}
            </span>
            {!installmentDateCheck.valid && (
              <span className="dept-inline-pill" data-tone="danger">
                Exceeds {INSTALLMENT_MAX_DAYS}-Day Max ({installmentDateCheck.daysSpan}d)
              </span>
            )}
          </div>
        )}
      </div>
    ) : null;

  function renderFacilityFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="ccClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="ccClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Summit Industrial Park Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTitle">{config.titleLabel} *</label>
          <input
            id="ccTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRef">Reference #</label>
          <input
            id="ccRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTerm">Credit Term</label>
          <select
            id="ccTerm"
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
          <label htmlFor="ccLimit">Credit Limit (PHP) *</label>
          <input
            id="ccLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="0.00"
            aria-describedby="ccLimitHint"
            required
          />
          <span id="ccLimitHint" className="cc-field-hint">
            Amber warning triggers above 85%; red alert above 100%.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccUtilized">Utilized Amount (PHP) *</label>
          <input
            id="ccUtilized"
            type="number"
            min="0"
            step="0.01"
            value={utilizedAmount}
            onChange={(e) => setUtilizedAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRisk">Risk Rating</label>
          <select
            id="ccRisk"
            value={riskRating}
            onChange={(e) => {
              setRiskRating(e.target.value);
              setRiskManuallySet(true);
            }}
            aria-describedby="ccRiskHint"
          >
            {RISK_RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
          <span id="ccRiskHint" className="cc-field-hint">
            Auto-suggested from utilization % (override anytime).
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccStatus">Account Status</label>
          <select
            id="ccStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="ccDueDate">Due / Maturity Date</label>
          <input
            id="ccDueDate"
            type="date"
            max={maxInstallmentDueDate}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby={isInstallmentTerm ? 'ccDueDateHint' : undefined}
          />
          {isInstallmentTerm && (
            <span
              id="ccDueDateHint"
              className={`cc-field-hint${!installmentDateCheck.valid ? ' cc-field-hint-danger' : ''}`}
            >
              {!installmentDateCheck.valid
                ? `Exceeds ${INSTALLMENT_MAX_DAYS}-day max window (must be on or before ${installmentDateCheck.maxDate}).`
                : `2-Gives 50/50 policy: max ${INSTALLMENT_MAX_DAYS} days (1 month) from review/order date (up to ${maxInstallmentDueDate}).`}
            </span>
          )}
        </div>

        <div className="dept-field">
          <label htmlFor="ccLastFollowUp">Last Credit Review</label>
          <input
            id="ccLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="ccNotes">Credit Analyst Notes</label>
          <input
            id="ccNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Collateral remarks, PDC schedule, or credit hold notes..."
          />
        </div>
      </div>
    );
  }

  return () => {
      active = false;
    };
  }, [divisionTitle, config]);

  const kpis = useMemo(() => config.computeKpis(records), [config, records]);

  const chipCounts = useMemo(() => {
    let over = 0;
    let near = 0;
    let healthy = 0;
    records.forEach((rec) => {
      const pct = computeUtilizationPercent(
        rec.metadata?.creditLimit,
        rec.metadata?.utilizedAmount ?? rec.amount
      );
      if (pct > 100) over += 1;
      else if (pct > 85) near += 1;
      else healthy += 1;
    });
    return { all: records.length, over, near, healthy };
  }, [records]);

  const livePreview = useMemo(() => {
    const limit = Number(creditLimit || 0);
    const utilized = Number(utilizedAmount || 0);
    const utilPct = computeUtilizationPercent(limit, utilized);
    const suggestedRisk = getSuggestedRiskRating(limit, utilized);
    const riskRank = (r) => RISK_RATINGS.indexOf(r);
    const hasUnderRatedRisk =
      (creditLimit !== '' || utilizedAmount !== '') &&
      riskRank(riskRating) < riskRank(suggestedRisk);

    return {
      limit,
      utilized,
      available: limit - utilized,
      utilPct,
      tone: getUtilizationTone(utilPct),
      suggestedRisk,
      suggestedTone: RISK_TONES[suggestedRisk] || 'info',
      hasUnderRatedRisk,
    };
  }, [creditLimit, utilizedAmount, riskRating]);

  useEffect(() => {
    if (riskManuallySet) return;
    if (creditLimit === '' && utilizedAmount === '') return;
    setRiskRating(getSuggestedRiskRating(creditLimit, utilizedAmount));
  }, [creditLimit, utilizedAmount, riskManuallySet]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    riskFilter !== 'all' ||
    utilChip !== 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((rec) => {
      const limit = Number(rec.metadata?.creditLimit || 0);
      const utilized = Number(rec.metadata?.utilizedAmount ?? rec.amount ?? 0);
      const utilPct = computeUtilizationPercent(limit, utilized);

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
      const matchesRisk = riskFilter === 'all' || rec.category === riskFilter;

      const matchesChip =
        utilChip === 'all' ||
        (utilChip === 'over' && utilPct > 100) ||
        (utilChip === 'near' && utilPct > 85 && utilPct <= 100) ||
        (utilChip === 'healthy' && utilPct <= 85);

      return matchesSearch && matchesStatus && matchesRisk && matchesChip;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'util-desc') {
        const ua = computeUtilizationPercent(
          a.metadata?.creditLimit,
          a.metadata?.utilizedAmount ?? a.amount
        );
        const ub = computeUtilizationPercent(
          b.metadata?.creditLimit,
          b.metadata?.utilizedAmount ?? b.amount
        );
        return ub - ua;
      }
      if (sortBy === 'limit-desc') {
        const liveAssessmentSummary =
    creditLimit !== '' || utilizedAmount !== '' ? (
      <div className="cc-live-preview" role="status" aria-live="polite">
        <span>
          Live Assessment: <strong>{formatPhp(livePreview.utilized)}</strong> of{' '}
          <strong>{formatPhp(livePreview.limit)}</strong>
        </span>
        <span className="dept-inline-pill" data-tone={livePreview.tone}>
          Utilization: {livePreview.utilPct.toFixed(1)}%
          {livePreview.utilPct > 100
            ? ' (Over Limit)'
            : livePreview.utilPct > 85
              ? ' (Near Limit)'
              : ''}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.available < 0 ? 'danger' : 'info'}
        >
          {livePreview.available < 0
            ? `Excess: ${formatPhp(Math.abs(livePreview.available))}`
            : `Available: ${formatPhp(livePreview.available)}`}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.suggestedTone}
        >
          Suggested Risk: {livePreview.suggestedRisk}
        </span>
        {livePreview.hasUnderRatedRisk && (
          <button
            type="button"
            className="cc-inline-action"
            onClick={() => {
              setRiskRating(livePreview.suggestedRisk);
              setRiskManuallySet(false);
            }}
          >
            Apply {livePreview.suggestedRisk}
          </button>
        )}
        {isInstallmentTerm && (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% Upon Order: {formatPhp(liveTwoGivesSplit.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% After Delivery: {formatPhp(liveTwoGivesSplit.afterDelivery)}
            </span>
            {!installmentDateCheck.valid && (
              <span className="dept-inline-pill" data-tone="danger">
                Exceeds {INSTALLMENT_MAX_DAYS}-Day Max ({installmentDateCheck.daysSpan}d)
              </span>
            )}
          </div>
        )}
      </div>
    ) : null;

  function renderFacilityFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="ccClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="ccClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Summit Industrial Park Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTitle">{config.titleLabel} *</label>
          <input
            id="ccTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRef">Reference #</label>
          <input
            id="ccRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTerm">Credit Term</label>
          <select
            id="ccTerm"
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
          <label htmlFor="ccLimit">Credit Limit (PHP) *</label>
          <input
            id="ccLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="0.00"
            aria-describedby="ccLimitHint"
            required
          />
          <span id="ccLimitHint" className="cc-field-hint">
            Amber warning triggers above 85%; red alert above 100%.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccUtilized">Utilized Amount (PHP) *</label>
          <input
            id="ccUtilized"
            type="number"
            min="0"
            step="0.01"
            value={utilizedAmount}
            onChange={(e) => setUtilizedAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRisk">Risk Rating</label>
          <select
            id="ccRisk"
            value={riskRating}
            onChange={(e) => {
              setRiskRating(e.target.value);
              setRiskManuallySet(true);
            }}
            aria-describedby="ccRiskHint"
          >
            {RISK_RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
          <span id="ccRiskHint" className="cc-field-hint">
            Auto-suggested from utilization % (override anytime).
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccStatus">Account Status</label>
          <select
            id="ccStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="ccDueDate">Due / Maturity Date</label>
          <input
            id="ccDueDate"
            type="date"
            max={maxInstallmentDueDate}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby={isInstallmentTerm ? 'ccDueDateHint' : undefined}
          />
          {isInstallmentTerm && (
            <span
              id="ccDueDateHint"
              className={`cc-field-hint${!installmentDateCheck.valid ? ' cc-field-hint-danger' : ''}`}
            >
              {!installmentDateCheck.valid
                ? `Exceeds ${INSTALLMENT_MAX_DAYS}-day max window (must be on or before ${installmentDateCheck.maxDate}).`
                : `2-Gives 50/50 policy: max ${INSTALLMENT_MAX_DAYS} days (1 month) from review/order date (up to ${maxInstallmentDueDate}).`}
            </span>
          )}
        </div>

        <div className="dept-field">
          <label htmlFor="ccLastFollowUp">Last Credit Review</label>
          <input
            id="ccLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="ccNotes">Credit Analyst Notes</label>
          <input
            id="ccNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Collateral remarks, PDC schedule, or credit hold notes..."
          />
        </div>
      </div>
    );
  }

  return (
          Number(b.metadata?.creditLimit || 0) -
          Number(a.metadata?.creditLimit || 0)
        );
      }
      if (sortBy === 'due-asc') {
        const da = a.metadata?.dueDate || '9999-12-31';
        const db = b.metadata?.dueDate || '9999-12-31';
        return da.localeCompare(db);
      }
      return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
    });
  }, [records, search, statusFilter, riskFilter, utilChip, sortBy]);

  const filteredSummary = useMemo(() => {
    const totalLimit = filtered.reduce(
      (sum, rec) => sum + Number(rec.metadata?.creditLimit || 0),
      0
    );
    const totalUtilized = filtered.reduce(
      (sum, rec) =>
        sum + Number(rec.metadata?.utilizedAmount ?? rec.amount ?? 0),
      0
    );
    const utilPct = computeUtilizationPercent(totalLimit, totalUtilized);
    return {
      totalLimit,
      totalUtilized,
      utilPct,
      tone: getUtilizationTone(utilPct),
    };
  }, [filtered]);

  function clearAllFilters() {
    setSearch('');
    setStatusFilter('all');
    setRiskFilter('all');
    setUtilChip('all');
  }

  function resetForm(closeDrawer = false) {
    setEditingId(null);
    setClientName('');
    setTitle('');
    setReferenceNo('');
    setCreditTerm(config.creditTermOptions[0]);
    setCreditLimit('');
    setUtilizedAmount('');
    setRiskRating(RISK_RATINGS[0]);
    setRiskManuallySet(false);
    setStatus(config.statuses[0]);
    setDueDate('');
    setLastFollowUp(new Date().toISOString().slice(0, 10));
    setNotes('');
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
    setClientName(rec.metadata?.clientName || '');
    setTitle(rec.title || '');
    setReferenceNo(rec.referenceNo || '');
    setCreditTerm(
      config.creditTermOptions.includes(rec.metadata?.creditTerm)
        ? rec.metadata.creditTerm
        : config.creditTermOptions[0]
    );
    setCreditLimit(
      rec.metadata?.creditLimit !== undefined
        ? String(rec.metadata.creditLimit)
        : ''
    );
    setUtilizedAmount(
      rec.metadata?.utilizedAmount !== undefined
        ? String(rec.metadata.utilizedAmount)
        : String(rec.amount ?? '')
    );
    setRiskRating(
      RISK_RATINGS.includes(rec.category) ? rec.category : RISK_RATINGS[0]
    );
    setRiskManuallySet(true);
    setStatus(rec.status || config.statuses[0]);
    setDueDate(rec.metadata?.dueDate || '');
    setLastFollowUp(
      rec.metadata?.lastFollowUp || new Date().toISOString().slice(0, 10)
    );
    setNotes(rec.notes || '');
    setIsFormOpen(true);
  }

  const isInstallmentTerm = isInstallmentTermDivision(divisionTitle);
  const maxInstallmentDueDate = isInstallmentTerm
    ? getInstallmentMaxDueDate(lastFollowUp || undefined, INSTALLMENT_MAX_DAYS)
    : undefined;
  const installmentDateCheck = isInstallmentTerm
    ? validateInstallmentMaxDays(
        lastFollowUp || undefined,
        dueDate,
        INSTALLMENT_MAX_DAYS
      )
    : { valid: true, daysSpan: 0, maxDate: '' };
  const liveTwoGivesSplit = computeTwoGivesSplit(utilizedAmount || 0);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!clientName.trim() || !title.trim() || saving) return;

    if (isInstallmentTerm && !installmentDateCheck.valid) {
      setNotice({
        tone: 'danger',
        message: `Installment & Term Credit is limited to a maximum of ${INSTALLMENT_MAX_DAYS} days (1 month). Please choose a due date on or before ${installmentDateCheck.maxDate}.`,
      });
      return;
    }

    setSaving(true);
    try {
      const limitNum = Math.max(0, Number(creditLimit || 0));
      const utilizedNum = Math.max(0, Number(utilizedAmount || 0));
      const today = new Date().toISOString().slice(0, 10);

      const payload = {
        division: divisionTitle,
        title: title.trim(),
        category: riskRating,
        referenceNo:
          referenceNo.trim() ||
          `${config.referencePrefix}-${String(Date.now()).slice(-6)}`,
        amount: utilizedNum,
        status,
        recordDate: lastFollowUp || today,
        notes: notes.trim(),
        metadata: {
          clientName: clientName.trim(),
          creditLimit: limitNum,
          utilizedAmount: utilizedNum,
          creditTerm,
          dueDate: dueDate || '',
          lastFollowUp: lastFollowUp || today,
        },
      };

      if (editingId) {
        const updated = await updateDepartmentRecord(
          'credit-collection',
          editingId,
          payload
        );
        if (updated) {
          setRecords((prev) =>
            prev.map((item) => (item.id === editingId ? updated : item))
          );
          setNotice({
            tone: 'success',
            message: `Updated ${payload.metadata.clientName} (${payload.referenceNo}).`,
          });
        }
      } else {
        const created = await createDepartmentRecord(
          'credit-collection',
          payload
        );
        setRecords((prev) => [created, ...prev]);
        setNotice({
          tone: 'success',
          message: `Added ${payload.metadata.clientName} (${payload.referenceNo}).`,
        });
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
      setNotice({
        tone: 'info',
        message: `Status for ${rec.metadata?.clientName || rec.title} set to ${nextStatus}.`,
      });
    }
  }

  async function handleConfirmDelete(rec) {
    await deleteDepartmentRecord('credit-collection', rec.id);
    if (editingId === rec.id) resetForm(true);
    setConfirmDeleteId(null);
    setRecords((prev) => prev.filter((item) => item.id !== rec.id));
    setNotice({
      tone: 'warning',
      message: `Removed ${rec.metadata?.clientName || rec.title} (${rec.referenceNo || 'record'}).`,
    });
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
      const limit = Number(rec.metadata?.creditLimit || 0);
      const utilized = Number(rec.metadata?.utilizedAmount ?? rec.amount ?? 0);
      const utilPct = computeUtilizationPercent(limit, utilized);
      return [
        rec.referenceNo || '—',
        rec.metadata?.clientName || '—',
        rec.title || '—',
        rec.metadata?.creditTerm || '—',
        formatPhp(limit),
        formatPhp(utilized),
        `${utilPct.toFixed(1)}%`,
        rec.category || '—',
        rec.metadata?.dueDate || '—',
        rec.status || '—',
      ];
    });

    autoTable(doc, {
      startY: 34,
      head: [
        [
          'Ref #',
          'Client',
          'Facility',
          'Credit Term',
          'Credit Limit',
          'Utilized',
          'Util %',
          'Risk',
          'Due Date',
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

  const liveAssessmentSummary =
    creditLimit !== '' || utilizedAmount !== '' ? (
      <div className="cc-live-preview" role="status" aria-live="polite">
        <span>
          Live Assessment: <strong>{formatPhp(livePreview.utilized)}</strong> of{' '}
          <strong>{formatPhp(livePreview.limit)}</strong>
        </span>
        <span className="dept-inline-pill" data-tone={livePreview.tone}>
          Utilization: {livePreview.utilPct.toFixed(1)}%
          {livePreview.utilPct > 100
            ? ' (Over Limit)'
            : livePreview.utilPct > 85
              ? ' (Near Limit)'
              : ''}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.available < 0 ? 'danger' : 'info'}
        >
          {livePreview.available < 0
            ? `Excess: ${formatPhp(Math.abs(livePreview.available))}`
            : `Available: ${formatPhp(livePreview.available)}`}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.suggestedTone}
        >
          Suggested Risk: {livePreview.suggestedRisk}
        </span>
        {livePreview.hasUnderRatedRisk && (
          <button
            type="button"
            className="cc-inline-action"
            onClick={() => {
              setRiskRating(livePreview.suggestedRisk);
              setRiskManuallySet(false);
            }}
          >
            Apply {livePreview.suggestedRisk}
          </button>
        )}
        {isInstallmentTerm && (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% Upon Order: {formatPhp(liveTwoGivesSplit.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% After Delivery: {formatPhp(liveTwoGivesSplit.afterDelivery)}
            </span>
            {!installmentDateCheck.valid && (
              <span className="dept-inline-pill" data-tone="danger">
                Exceeds {INSTALLMENT_MAX_DAYS}-Day Max ({installmentDateCheck.daysSpan}d)
              </span>
            )}
          </div>
        )}
      </div>
    ) : null;

  function renderFacilityFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="ccClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="ccClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Summit Industrial Park Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTitle">{config.titleLabel} *</label>
          <input
            id="ccTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRef">Reference #</label>
          <input
            id="ccRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTerm">Credit Term</label>
          <select
            id="ccTerm"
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
          <label htmlFor="ccLimit">Credit Limit (PHP) *</label>
          <input
            id="ccLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="0.00"
            aria-describedby="ccLimitHint"
            required
          />
          <span id="ccLimitHint" className="cc-field-hint">
            Amber warning triggers above 85%; red alert above 100%.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccUtilized">Utilized Amount (PHP) *</label>
          <input
            id="ccUtilized"
            type="number"
            min="0"
            step="0.01"
            value={utilizedAmount}
            onChange={(e) => setUtilizedAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRisk">Risk Rating</label>
          <select
            id="ccRisk"
            value={riskRating}
            onChange={(e) => {
              setRiskRating(e.target.value);
              setRiskManuallySet(true);
            }}
            aria-describedby="ccRiskHint"
          >
            {RISK_RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
          <span id="ccRiskHint" className="cc-field-hint">
            Auto-suggested from utilization % (override anytime).
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccStatus">Account Status</label>
          <select
            id="ccStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="ccDueDate">Due / Maturity Date</label>
          <input
            id="ccDueDate"
            type="date"
            max={maxInstallmentDueDate}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby={isInstallmentTerm ? 'ccDueDateHint' : undefined}
          />
          {isInstallmentTerm && (
            <span
              id="ccDueDateHint"
              className={`cc-field-hint${!installmentDateCheck.valid ? ' cc-field-hint-danger' : ''}`}
            >
              {!installmentDateCheck.valid
                ? `Exceeds ${INSTALLMENT_MAX_DAYS}-day max window (must be on or before ${installmentDateCheck.maxDate}).`
                : `2-Gives 50/50 policy: max ${INSTALLMENT_MAX_DAYS} days (1 month) from review/order date (up to ${maxInstallmentDueDate}).`}
            </span>
          )}
        </div>

        <div className="dept-field">
          <label htmlFor="ccLastFollowUp">Last Credit Review</label>
          <input
            id="ccLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="ccNotes">Credit Analyst Notes</label>
          <input
            id="ccNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Collateral remarks, PDC schedule, or credit hold notes..."
          />
        </div>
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
        <section className="dept-card" aria-label={`${config.title} Assessment`}>
          <nav
            className="cc-division-nav"
            aria-label="Business Credit divisions"
          >
            {BUSINESS_CREDIT_TABS.map((tab) => (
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
              <CreditCard size={18} aria-hidden="true" /> {config.title}
            </h3>
            <div className="cc-header-actions">
              <button
                type="button"
                className="dept-btn"
                aria-expanded={isFormOpen}
                aria-controls="businessCreditFormPanel"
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

          {notice && (
            <div
              className="dept-sync-notice"
              data-tone={notice.tone}
              role="status"
              aria-live="polite"
            >
              <span>{notice.message}</span>
              <button
                type="button"
                className="dept-sync-dismiss"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
              >
                <X size={13} aria-hidden="true" />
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
              id="businessCreditFormPanel"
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
                {renderFacilityFormFields()}
                {liveAssessmentSummary}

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
              aria-label="Quick utilization filters"
            >
              {[
                { key: 'all', label: 'All Accounts', count: chipCounts.all },
                {
                  key: 'over',
                  label: 'Over Limit (>100%)',
                  count: chipCounts.over,
                },
                {
                  key: 'near',
                  label: 'Near Limit (>85%)',
                  count: chipCounts.near,
                },
                {
                  key: 'healthy',
                  label: 'Healthy (<=85%)',
                  count: chipCounts.healthy,
                },
              ].map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className="cc-chip"
                  aria-pressed={utilChip === chip.key}
                  onClick={() => setUtilChip(chip.key)}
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
              aria-label="Search credit accounts"
              placeholder="Search client, facility, reference, term, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter by risk rating"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
            >
              <option value="all">All Risk Ratings</option>
              {RISK_RATINGS.map((rating) => (
                <option key={rating} value={rating}>
                  {rating}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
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
              aria-label="Sort credit accounts"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="util-desc">Sort: Highest Utilization</option>
              <option value="limit-desc">Sort: Highest Limit</option>
              <option value="due-asc">Sort: Soonest Due Date</option>
              <option value="recent">Sort: Most Recent</option>
            </select>
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => exportBusinessCreditCsv(config.slug, filtered)}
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
                {config.title} credit assessment records
              </caption>
              <thead>
                <tr>
                  <th scope="col">Ref #</th>
                  <th scope="col">Client &amp; Facility</th>
                  <th scope="col">Terms &amp; Dates</th>
                  <th scope="col">Limit vs. Utilized</th>
                  <th scope="col">Utilization &amp; Risk</th>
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
                    const limit = Number(rec.metadata?.creditLimit || 0);
                    const utilized = Number(
                      rec.metadata?.utilizedAmount ?? rec.amount ?? 0
                    );
                    const utilPct = computeUtilizationPercent(limit, utilized);
                    const utilTone = getUtilizationTone(utilPct);
                    const rowBadges = config.computeRowBadges?.(rec) || [];
                    const priority =
                      utilPct > 100
                        ? 'danger'
                        : utilPct > 85
                          ? 'warning'
                          : undefined;

                    const liveAssessmentSummary =
    creditLimit !== '' || utilizedAmount !== '' ? (
      <div className="cc-live-preview" role="status" aria-live="polite">
        <span>
          Live Assessment: <strong>{formatPhp(livePreview.utilized)}</strong> of{' '}
          <strong>{formatPhp(livePreview.limit)}</strong>
        </span>
        <span className="dept-inline-pill" data-tone={livePreview.tone}>
          Utilization: {livePreview.utilPct.toFixed(1)}%
          {livePreview.utilPct > 100
            ? ' (Over Limit)'
            : livePreview.utilPct > 85
              ? ' (Near Limit)'
              : ''}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.available < 0 ? 'danger' : 'info'}
        >
          {livePreview.available < 0
            ? `Excess: ${formatPhp(Math.abs(livePreview.available))}`
            : `Available: ${formatPhp(livePreview.available)}`}
        </span>
        <span
          className="dept-inline-pill"
          data-tone={livePreview.suggestedTone}
        >
          Suggested Risk: {livePreview.suggestedRisk}
        </span>
        {livePreview.hasUnderRatedRisk && (
          <button
            type="button"
            className="cc-inline-action"
            onClick={() => {
              setRiskRating(livePreview.suggestedRisk);
              setRiskManuallySet(false);
            }}
          >
            Apply {livePreview.suggestedRisk}
          </button>
        )}
        {isInstallmentTerm && (
          <div className="cc-split-breakdown">
            <span className="dept-inline-pill" data-tone="info">
              50% Upon Order: {formatPhp(liveTwoGivesSplit.uponOrder)}
            </span>
            <span className="dept-inline-pill" data-tone="success">
              50% After Delivery: {formatPhp(liveTwoGivesSplit.afterDelivery)}
            </span>
            {!installmentDateCheck.valid && (
              <span className="dept-inline-pill" data-tone="danger">
                Exceeds {INSTALLMENT_MAX_DAYS}-Day Max ({installmentDateCheck.daysSpan}d)
              </span>
            )}
          </div>
        )}
      </div>
    ) : null;

  function renderFacilityFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="ccClientName">Client / Company Name *</label>
          <input
            ref={clientInputRef}
            id="ccClientName"
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Summit Industrial Park Corp."
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTitle">{config.titleLabel} *</label>
          <input
            id="ccTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRef">Reference #</label>
          <input
            id="ccRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccTerm">Credit Term</label>
          <select
            id="ccTerm"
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
          <label htmlFor="ccLimit">Credit Limit (PHP) *</label>
          <input
            id="ccLimit"
            type="number"
            min="0"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            placeholder="0.00"
            aria-describedby="ccLimitHint"
            required
          />
          <span id="ccLimitHint" className="cc-field-hint">
            Amber warning triggers above 85%; red alert above 100%.
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccUtilized">Utilized Amount (PHP) *</label>
          <input
            id="ccUtilized"
            type="number"
            min="0"
            step="0.01"
            value={utilizedAmount}
            onChange={(e) => setUtilizedAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="ccRisk">Risk Rating</label>
          <select
            id="ccRisk"
            value={riskRating}
            onChange={(e) => {
              setRiskRating(e.target.value);
              setRiskManuallySet(true);
            }}
            aria-describedby="ccRiskHint"
          >
            {RISK_RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
          <span id="ccRiskHint" className="cc-field-hint">
            Auto-suggested from utilization % (override anytime).
          </span>
        </div>

        <div className="dept-field">
          <label htmlFor="ccStatus">Account Status</label>
          <select
            id="ccStatus"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {config.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="dept-field">
          <label htmlFor="ccDueDate">Due / Maturity Date</label>
          <input
            id="ccDueDate"
            type="date"
            max={maxInstallmentDueDate}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-describedby={isInstallmentTerm ? 'ccDueDateHint' : undefined}
          />
          {isInstallmentTerm && (
            <span
              id="ccDueDateHint"
              className={`cc-field-hint${!installmentDateCheck.valid ? ' cc-field-hint-danger' : ''}`}
            >
              {!installmentDateCheck.valid
                ? `Exceeds ${INSTALLMENT_MAX_DAYS}-day max window (must be on or before ${installmentDateCheck.maxDate}).`
                : `2-Gives 50/50 policy: max ${INSTALLMENT_MAX_DAYS} days (1 month) from review/order date (up to ${maxInstallmentDueDate}).`}
            </span>
          )}
        </div>

        <div className="dept-field">
          <label htmlFor="ccLastFollowUp">Last Credit Review</label>
          <input
            id="ccLastFollowUp"
            type="date"
            value={lastFollowUp}
            onChange={(e) => setLastFollowUp(e.target.value)}
          />
        </div>

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="ccNotes">Credit Analyst Notes</label>
          <input
            id="ccNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Collateral remarks, PDC schedule, or credit hold notes..."
          />
        </div>
      </div>
    );
  }

  return (
                      <tr
                        key={rec.id}
                        className="cc-row-priority"
                        data-priority={priority}
                      >
                        <td className="cc-num">{rec.referenceNo || '—'}</td>
                        <td>
                          <strong>
                            {rec.metadata?.clientName || rec.title}
                          </strong>
                          <div className="cc-row-notes">{rec.title}</div>
                          {rec.notes && (
                            <div className="cc-row-notes">{rec.notes}</div>
                          )}
                        </td>
                        <td>
                          <div className="cc-meta-stack">
                            <span>
                              <strong>Term:</strong>{' '}
                              {rec.metadata?.creditTerm || '—'}
                            </span>
                            <span>
                              <strong>Due:</strong>{' '}
                              {rec.metadata?.dueDate || '—'}
                            </span>
                            <span>
                              <strong>Reviewed:</strong>{' '}
                              {rec.metadata?.lastFollowUp ||
                                rec.recordDate ||
                                '—'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="cc-meta-stack">
                            <span>
                              <strong>Limit:</strong>{' '}
                              <span className="cc-num">{formatPhp(limit)}</span>
                            </span>
                            <span>
                              <strong>Utilized:</strong>{' '}
                              <span className="cc-num">
                                {formatPhp(utilized)}
                              </span>
                            </span>
                            {isInstallmentTerm && utilized > 0 && (() => {
                              const split = computeTwoGivesSplit(utilized);
                              return (
                                <div className="cc-row-split">
                                  <span className="cc-row-split-item cc-num">
                                    <strong>50% Order:</strong>{' '}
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
                            {rowBadges.map((badge) => (
                              <span
                                key={badge.label}
                                className="dept-inline-pill"
                                data-tone={badge.tone}
                              >
                                {badge.label}
                              </span>
                            ))}
                          </div>
                          <div className="cc-util-meter">
                            <div
                              className="cc-util-track"
                              role="progressbar"
                              aria-label="Credit utilization percentage"
                              aria-valuenow={Math.round(utilPct)}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              <div
                                className="cc-util-fill"
                                data-tone={utilTone}
                                style={{
                                  width: `${Math.min(100, Math.max(0, utilPct))}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td>
                          <select
                            className="dept-status-select"
                            data-tone={
                              config.statusTones[rec.status] || 'neutral'
                            }
                            aria-label={`Status for ${rec.metadata?.clientName || rec.title}`}
                            value={rec.status}
                            onChange={(e) =>
                              handleStatusChange(rec, e.target.value)
                            }
                          >
                            {config.statuses.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div className="cc-action-group">
                            {confirmDeleteId === rec.id ? (
                              <div className="cc-confirm-delete">
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-danger cc-action-btn"
                                  onClick={() => handleConfirmDelete(rec)}
                                  aria-label={`Confirm delete ${rec.metadata?.clientName || rec.title}`}
                                >
                                  <Check size={13} aria-hidden="true" /> Confirm
                                </button>
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-soft cc-action-btn"
                                  onClick={() => setConfirmDeleteId(null)}
                                  aria-label="Cancel delete"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-soft cc-action-btn"
                                  onClick={() => handleStartEdit(rec)}
                                  aria-label={`Edit ${rec.metadata?.clientName || rec.title}`}
                                >
                                  <Edit3 size={13} aria-hidden="true" /> Edit
                                </button>
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-danger cc-action-btn"
                                  onClick={() => setConfirmDeleteId(rec.id)}
                                  aria-label={`Delete ${rec.metadata?.clientName || rec.title}`}
                                >
                                  <Trash2 size={13} aria-hidden="true" /> Delete
                                </button>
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
                          <span className="cc-tfoot-metric">
                            Limit:{' '}
                            <strong className="cc-num">
                              {formatPhp(filteredSummary.totalLimit)}
                            </strong>
                          </span>
                          <span className="cc-tfoot-metric">
                            Utilized:{' '}
                            <strong className="cc-num">
                              {formatPhp(filteredSummary.totalUtilized)}
                            </strong>
                          </span>
                          <span
                            className="dept-inline-pill cc-num"
                            data-tone={filteredSummary.tone}
                          >
                            Filtered Util: {filteredSummary.utilPct.toFixed(1)}%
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

      <DepartmentEditModal
        isOpen={Boolean(editingId)}
        title={`Edit ${config.entityLabel}`}
        referenceNo={referenceNo || editingId}
        onClose={() => resetForm(true)}
        onSubmit={handleSubmit}
        saving={saving}
        saveLabel="Save Changes"
        savingLabel="Updating..."
        summary={liveAssessmentSummary}
      >
        {renderFacilityFormFields()}
      </DepartmentEditModal>
    </DashboardView>
  );
}
