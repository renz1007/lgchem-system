import { useEffect, useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Download,
  Edit3,
  FileText,
  Headset,
  Plug,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { DepartmentEditModal } from '@/components/departments/department-edit-modal';
import {
  AFTER_SALES_CONFIG,
  computeAfterSalesKpis,
  computeAfterSalesRowBadges,
} from '@/config/after-sales-config';
import {
  createDepartmentRecord,
  deleteDepartmentRecord,
  exportDepartmentRecordsCsv,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import '@/styles/pages/department-modules.css';

function formatAmount(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

function defaultSlaDate() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
}

function buildInitialMeta(extraFields) {
  const initial = {};
  extraFields.forEach((field) => {
    if (field.key === 'priority') {
      initial[field.key] = 'Medium';
    } else if (field.key === 'slaDueDate') {
      initial[field.key] = defaultSlaDate();
    } else if (field.type === 'select' && field.options?.length) {
      initial[field.key] = field.options[0];
    } else {
      initial[field.key] = '';
    }
  });
  return initial;
}

export function AfterSalesDivisionPage({ divisionTitle }) {
  const config =
    AFTER_SALES_CONFIG[divisionTitle] ||
    AFTER_SALES_CONFIG['Help Desk & Omnichannel Support'];

  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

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
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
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
    let active = true;
    setLoadingRecords(true);
    listDepartmentRecords('after-sales', divisionTitle)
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
            const entry = await createDepartmentRecord('after-sales', {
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
      })
      .finally(() => {
        if (active) setLoadingRecords(false);
      });

    function renderAfterSalesFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="asTitle">{config.titleLabel}</label>
          <input
            id="asTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asCategory">Category</label>
          <select
            id="asCategory"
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
          <label htmlFor="asRef">Ticket / Ref #</label>
          <input
            id="asRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asAmount">{config.amountLabel}</label>
          <input
            id="asAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asStatus">Status</label>
          <select
            id="asStatus"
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
          <label htmlFor="asDate">Logged Date</label>
          <input
            id="asDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`asMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`asMeta-${field.key}`}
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
                id={`asMeta-${field.key}`}
                type={field.type}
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
          <label htmlFor="asNotes">Resolution Notes / Service Log</label>
          <input
            id="asNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Cylinder count, inspection remarks, or customer feedback..."
          />
        </div>
      </div>
    );
  }

  return () => {
      active = false;
    };
  }, [divisionTitle, config]);

  const kpis = useMemo(
    () => computeAfterSalesKpis(records, config.valueKpiLabel),
    [records, config.valueKpiLabel]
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
      const matchesPriority =
        priorityFilter === 'all' ||
        (rec.metadata?.priority || 'Medium') === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [records, search, statusFilter, priorityFilter]);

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
      const normalizedMeta = {
        customerName: String(meta.customerName || '').trim(),
        orderRef: String(meta.orderRef || '').trim(),
        priority: meta.priority || 'Medium',
        slaDueDate: meta.slaDueDate || defaultSlaDate(),
        assignedTech: String(meta.assignedTech || '').trim(),
      };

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
          'after-sales',
          editingId,
          payload
        );
        if (updated) {
          setRecords((prev) =>
            prev.map((item) => (item.id === editingId ? updated : item))
          );
        }
      } else {
        const created = await createDepartmentRecord('after-sales', payload);
        setRecords((prev) => [created, ...prev]);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id, nextStatus) {
    const updated = await updateDepartmentRecord('after-sales', id, {
      status: nextStatus,
    });
    if (updated) {
      setRecords((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
    }
  }

  async function handleDelete(id) {
    await deleteDepartmentRecord('after-sales', id);
    if (editingId === id) resetForm();
    setRecords((prev) => prev.filter((item) => item.id !== id));
  }

  function handleExportPdf() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    doc.setFontSize(16);
    doc.setTextColor(143, 7, 31);
    doc.text(`LGChem After-Sales — ${config.title}`, 14, 16);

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

    const rows = filtered.map((rec) => [
      rec.referenceNo || '—',
      rec.title,
      rec.metadata?.customerName || '—',
      rec.metadata?.orderRef || '—',
      rec.metadata?.priority || 'Medium',
      rec.metadata?.slaDueDate || '—',
      rec.metadata?.assignedTech || 'Unassigned',
      formatAmount(rec.amount),
      rec.status,
    ]);

    autoTable(doc, {
      startY: 34,
      head: [
        [
          'Ticket #',
          config.titleLabel,
          'Customer',
          'Order Ref',
          'Priority',
          'SLA Due',
          'Assigned Tech',
          'Amount',
          'Status',
        ],
      ],
      body:
        rows.length > 0
          ? rows
          : [['—', `No ${config.entityLabel.toLowerCase()}s found`, '', '', '', '', '', '', '']],
      headStyles: { fillColor: [210, 10, 46] },
      styles: { fontSize: 8.2, cellPadding: 2.4 },
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    doc.save(`lgchem-after-sales-${config.slug}-${dateStamp}.pdf`);
  }

  function renderAfterSalesFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="asTitle">{config.titleLabel}</label>
          <input
            id="asTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asCategory">Category</label>
          <select
            id="asCategory"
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
          <label htmlFor="asRef">Ticket / Ref #</label>
          <input
            id="asRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asAmount">{config.amountLabel}</label>
          <input
            id="asAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asStatus">Status</label>
          <select
            id="asStatus"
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
          <label htmlFor="asDate">Logged Date</label>
          <input
            id="asDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`asMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`asMeta-${field.key}`}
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
                id={`asMeta-${field.key}`}
                type={field.type}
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
          <label htmlFor="asNotes">Resolution Notes / Service Log</label>
          <input
            id="asNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Cylinder count, inspection remarks, or customer feedback..."
          />
        </div>
      </div>
    );
  }

  return (
    <DashboardView
      portalSubtitle={`After-Sales Portal — ${config.title}`}
      canManageAnnouncements={false}
      showAnnouncements={false}
    >
      <div className="dept-module">
        <section className="dept-card" aria-label={`${config.title} Workspace`}>
          <div className="dept-header">
            <h3>
              <Headset size={18} aria-hidden="true" /> {config.title}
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
              {renderAfterSalesFormFields()}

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
              placeholder="Search ticket, customer, order ref, technician, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: 1, minWidth: 200 }}
            />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="all">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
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
              onClick={() => exportDepartmentRecordsCsv('after-sales', filtered)}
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
                  <th>Ticket #</th>
                  <th>{config.titleLabel}</th>
                  <th>Category</th>
                  <th>SLA &amp; Assignment</th>
                  <th>Amount</th>
                  <th>Logged</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingRecords ? (
                  <tr>
                    <td colSpan={8} className="dept-empty">
                      Loading {config.entityLabel.toLowerCase()}s...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="dept-empty">
                      No matching {config.entityLabel.toLowerCase()}s found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => {
                    const rowBadges = computeAfterSalesRowBadges(rec);
                    function renderAfterSalesFormFields() {
    return (
      <div className="dept-form-grid">
        <div className="dept-field">
          <label htmlFor="asTitle">{config.titleLabel}</label>
          <input
            id="asTitle"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={config.titlePlaceholder}
            required
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asCategory">Category</label>
          <select
            id="asCategory"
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
          <label htmlFor="asRef">Ticket / Ref #</label>
          <input
            id="asRef"
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder={`Auto (${config.referencePrefix}-...)`}
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asAmount">{config.amountLabel}</label>
          <input
            id="asAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="dept-field">
          <label htmlFor="asStatus">Status</label>
          <select
            id="asStatus"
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
          <label htmlFor="asDate">Logged Date</label>
          <input
            id="asDate"
            type="date"
            value={recordDate}
            onChange={(e) => setRecordDate(e.target.value)}
          />
        </div>

        {config.extraFields.map((field) => (
          <div key={field.key} className="dept-field">
            <label htmlFor={`asMeta-${field.key}`}>{field.label}</label>
            {field.type === 'select' ? (
              <select
                id={`asMeta-${field.key}`}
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
                id={`asMeta-${field.key}`}
                type={field.type}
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
          <label htmlFor="asNotes">Resolution Notes / Service Log</label>
          <input
            id="asNotes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Cylinder count, inspection remarks, or customer feedback..."
          />
        </div>
      </div>
    );
  }

  return (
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
                            {rec.metadata?.customerName && (
                              <span>
                                <strong>Customer:</strong>{' '}
                                {rec.metadata.customerName}
                              </span>
                            )}
                            {rec.metadata?.orderRef && (
                              <span>
                                <strong>Order:</strong> {rec.metadata.orderRef}
                              </span>
                            )}
                            {rec.metadata?.slaDueDate && (
                              <span>
                                <strong>SLA Due:</strong>{' '}
                                {rec.metadata.slaDueDate}
                              </span>
                            )}
                            {rec.metadata?.assignedTech && (
                              <span>
                                <strong>Tech:</strong>{' '}
                                {rec.metadata.assignedTech}
                              </span>
                            )}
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
                          </div>
                        </td>
                        <td>{formatAmount(rec.amount)}</td>
                        <td>{rec.recordDate}</td>
                        <td>
                          <select
                            className="dept-status-select"
                            data-tone={
                              config.statusTones[rec.status] || 'neutral'
                            }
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
        referenceNo={referenceNo || editingId}
        onClose={resetForm}
        onSubmit={handleSubmit}
        saving={saving}
        saveLabel="Save Changes"
        savingLabel="Updating..."
        summary={
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span>
              Priority: <strong>{meta.priority || 'Medium'}</strong> · Status:{' '}
              <strong>{status}</strong>
            </span>
            <span>
              {config.amountLabel}:{' '}
              <strong>{formatAmount(Number(amount || 0))}</strong>
            </span>
          </div>
        }
      >
        {renderAfterSalesFormFields()}
      </DepartmentEditModal>
    </DashboardView>
  );
}
