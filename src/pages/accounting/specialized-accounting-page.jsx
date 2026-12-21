import { useEffect, useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Calculator,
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
import { SPECIALIZED_ACCOUNTING_CONFIG } from '@/config/specialized-accounting-config';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import {
  createDepartmentRecord,
  deleteDepartmentRecord,
  exportDepartmentRecordsCsv,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { syncSpecializedDivisionRecords } from '@/services/specialized-accounting-sync';
import { isApiConfigured } from '@/services/api-client';
import '@/styles/pages/department-modules.css';

function formatAmount(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

function buildInitialMeta(extraFields) {
  const initial = {};
  extraFields.forEach((field) => {
    initial[field.key] =
      field.type === 'select' && field.options?.length ? field.options[0] : '';
  });
  return initial;
}

export function SpecializedAccountingPage({ divisionTitle }) {
  const config =
    SPECIALIZED_ACCOUNTING_CONFIG[divisionTitle] ||
    SPECIALIZED_ACCOUNTING_CONFIG['Cost Accounting'];

  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(config.categories[0]);
  const [referenceNo, setReferenceNo] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState(config.statuses[0]);
  const [recordDate, setRecordDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');
  const [meta, setMeta] = useState(() => buildInitialMeta(config.extraFields));

  const seededDivisionsRef = useRef(new Set());

  useEffect(() => {
    setEditingId(null);
    setSyncNotice(null);
    setSearch('');
    setStatusFilter('all');
    setTitle('');
    setCategory(config.categories[0]);
    setReferenceNo('');
    setAmount('');
    setStatus(config.statuses[0]);
    setRecordDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setMeta(buildInitialMeta(config.extraFields));
  }, [divisionTitle, config]);

  useEffect(() => {
    function refreshDivisionRecords() {
      listDepartmentRecords('accounting', divisionTitle)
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
    let active = true;
    listDepartmentRecords('accounting', divisionTitle)
      .then(async (data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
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
        setRecords(list);
      })
      .catch(() => {
        if (active) setRecords([]);
      });

    function renderSpecFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="specTitle">{config.titleLabel}</label>
          <input
            id="specTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specCategory">Category</label>
          <select
            id="specCategory"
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
          <label htmlFor="specRef">Reference #</label>
          <input
            id="specRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specAmount">{config.amountLabel}</label>
          <input
            id="specAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specStatus">Status</label>
          <select
            id="specStatus"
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
          <label htmlFor="specDate">Date</label>
          <input
            id="specDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`specMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`specMeta-${field.key}`}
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
                id={`specMeta-${field.key}`}
                type={field.type}
                step={field.type === 'number' ? 'any' : undefined}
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

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="specNotes">Notes</label>
          <input
            id="specNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks or audit trail notes..."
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
      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setCategory(config.categories[0]);
    setReferenceNo('');
    setAmount('');
    setStatus(config.statuses[0]);
    setRecordDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setMeta(buildInitialMeta(config.extraFields));
  }

  function handleStartEdit(rec) {
    setEditingId(rec.id);
    setTitle(rec.title || '');
    setCategory(rec.category || config.categories[0]);
    setReferenceNo(rec.referenceNo || '');
    setAmount(rec.amount !== undefined ? String(rec.amount) : '');
    setStatus(rec.status || config.statuses[0]);
    setRecordDate(rec.recordDate || new Date().toISOString().slice(0, 10));
    setNotes(rec.notes || '');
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

      const payload = {
        division: divisionTitle,
        title: title.trim(),
        category,
        referenceNo:
          referenceNo.trim() ||
          `${config.referencePrefix}-${String(Date.now()).slice(-6)}`,
        amount: Number(amount || 0),
        status,
        recordDate,
        notes: notes.trim(),
        metadata: normalizedMeta,
      };

      if (editingId) {
        const updated = await updateDepartmentRecord(
          'accounting',
          editingId,
          payload
        );
        if (updated) {
          setRecords((prev) =>
            prev.map((item) => (item.id === editingId ? updated : item))
          );
        }
      } else {
        const created = await createDepartmentRecord('accounting', payload);
        setRecords((prev) => [created, ...prev]);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id, nextStatus) {
    const updated = await updateDepartmentRecord('accounting', id, {
      status: nextStatus,
    });
    if (updated) {
      setRecords((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
    }
  }

  async function handleDelete(id) {
    await deleteDepartmentRecord('accounting', id);
    if (editingId === id) resetForm();
    setRecords((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSyncPortalData() {
    setSyncing(true);
    setSyncNotice(null);
    try {
      const result = await syncSpecializedDivisionRecords(
        divisionTitle,
        records
      );
      if (result.createdRecords.length > 0) {
        setRecords((prev) => [...result.createdRecords, ...prev]);
      }
      setSyncNotice({ tone: result.tone, message: result.message });
    } catch {
      setSyncNotice({
        tone: 'danger',
        message: 'Could not sync portal data. Please try again.',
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
    doc.text(`LGChem Accounting — ${config.title}`, 14, 16);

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
          const formatted =
            f.type === 'number' && f.label.includes('PHP')
              ? formatAmount(val)
              : String(val);
          return `${f.label.replace(' (PHP)', '')}: ${formatted}`;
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
          'Details',
          config.amountLabel,
          'Date',
          'Status',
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
    doc.save(`lgchem-${config.slug}-${dateStamp}.pdf`);
  }

  function renderSpecFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="specTitle">{config.titleLabel}</label>
          <input
            id="specTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specCategory">Category</label>
          <select
            id="specCategory"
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
          <label htmlFor="specRef">Reference #</label>
          <input
            id="specRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specAmount">{config.amountLabel}</label>
          <input
            id="specAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specStatus">Status</label>
          <select
            id="specStatus"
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
          <label htmlFor="specDate">Date</label>
          <input
            id="specDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`specMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`specMeta-${field.key}`}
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
                id={`specMeta-${field.key}`}
                type={field.type}
                step={field.type === 'number' ? 'any' : undefined}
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

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="specNotes">Notes</label>
          <input
            id="specNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks or audit trail notes..."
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
      <div className="dept-module">
        <section className="dept-card" aria-label={`${config.title} Overview`}>
          <div className="dept-header">
            <h3>
              <Calculator size={18} aria-hidden="true" /> {config.title}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={handleSyncPortalData}
                disabled={syncing}
              >
                <RefreshCw size={14} aria-hidden="true" />
                {syncing ? 'Syncing...' : 'Sync from Portal Data'}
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

          {!editingId && (
            <form onSubmit={handleSubmit}>
              {renderSpecFormFields()}

              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  flexWrap: 'wrap',
                  marginBottom: 16,
                }}
              >
                <button type="submit" className="dept-btn" disabled={saving}>
                  <Plus size={14} aria-hidden="true" />{' '}
                  {saving ? 'Saving...' : `Add ${config.entityLabel}`}
                </button>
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
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={() => exportDepartmentRecordsCsv('accounting', filtered)}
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
                  <th>Ref #</th>
                  <th>{config.titleLabel}</th>
                  <th>Category</th>
                  <th>Details</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="dept-empty">
                      No matching {config.entityLabel.toLowerCase()}s found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => (
                    <tr key={rec.id}>
                      <td>{rec.referenceNo || '—'}</td>
                      <td>
                        <strong>{rec.title}</strong>
                        {rec.notes && (
                          <div
                            style={{
                              fontSize: 11,
                              color: 'var(--color-text-muted)',
                            }}
                          >
                            {rec.notes}
                          </div>
                        )}
                      </td>
                      <td>{rec.category}</td>
                      <td>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--color-text-muted)',
                            display: 'grid',
                            gap: 3,
                          }}
                        >
                          {config.extraFields.map((f) => {
                            const val = rec.metadata?.[f.key];
                            if (val === undefined || val === null || val === '')
                              return null;
                            const formatted =
                              f.type === 'number' &&
                              f.label.includes('PHP')
                                ? formatAmount(val)
                                : String(val);
                            function renderSpecFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="specTitle">{config.titleLabel}</label>
          <input
            id="specTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specCategory">Category</label>
          <select
            id="specCategory"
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
          <label htmlFor="specRef">Reference #</label>
          <input
            id="specRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specAmount">{config.amountLabel}</label>
          <input
            id="specAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specStatus">Status</label>
          <select
            id="specStatus"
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
          <label htmlFor="specDate">Date</label>
          <input
            id="specDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`specMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`specMeta-${field.key}`}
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
                id={`specMeta-${field.key}`}
                type={field.type}
                step={field.type === 'number' ? 'any' : undefined}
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

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="specNotes">Notes</label>
          <input
            id="specNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks or audit trail notes..."
          />
        </div>
      </div>
    );
  }

  return (
                              <span key={f.key}>
                                <strong>{f.label.replace(' (PHP)', '')}:</strong>{' '}
                                {formatted}
                              </span>
                            );
                          })}
                          {(() => {
                            const rowBadges =
                              config.computeRowBadges?.(rec) || [];
                            if (rowBadges.length === 0) return null;
                            function renderSpecFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="specTitle">{config.titleLabel}</label>
          <input
            id="specTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specCategory">Category</label>
          <select
            id="specCategory"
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
          <label htmlFor="specRef">Reference #</label>
          <input
            id="specRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specAmount">{config.amountLabel}</label>
          <input
            id="specAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="specStatus">Status</label>
          <select
            id="specStatus"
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
          <label htmlFor="specDate">Date</label>
          <input
            id="specDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`specMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`specMeta-${field.key}`}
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
                id={`specMeta-${field.key}`}
                type={field.type}
                step={field.type === 'number' ? 'any' : undefined}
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

        <div className="dept-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="specNotes">Notes</label>
          <input
            id="specNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional remarks or audit trail notes..."
          />
        </div>
      </div>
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
                      <td>{formatAmount(rec.amount)}</td>
                      <td>{rec.recordDate}</td>
                      <td>
                        <select
                          className="dept-status-select"
                          data-tone={config.statusTones[rec.status] || 'neutral'}
                          aria-label={`Status for ${rec.title}`}
                          value={rec.status}
                          onChange={(e) =>
                            handleStatusChange(rec.id, e.target.value)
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
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="dept-btn dept-btn-soft"
                            onClick={() => handleStartEdit(rec)}
                            aria-label={`Edit ${rec.title}`}
                          >
                            <Edit3 size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="dept-btn dept-btn-danger"
                            onClick={() => handleDelete(rec.id)}
                            aria-label={`Delete ${rec.title}`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <DepartmentEditModal
        isOpen={Boolean(editingId)}
        title={`Edit ${config.entityLabel}`}
        referenceNo={referenceNo || editingId}
        onClose={resetForm}
        onSubmit={handleSubmit}
        saving={saving}
        saveLabel="Save Changes"
        savingLabel="Updating..."
        summary={
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span>
              Category: <strong>{category}</strong> · Status:{' '}
              <strong>{status}</strong>
            </span>
            <span>
              {config.amountLabel}:{' '}
              <strong>{formatAmount(Number(amount || 0))}</strong>
            </span>
          </div>
        }
      >
        {renderSpecFormFields()}
      </DepartmentEditModal>
    </DashboardView>
  );
}
