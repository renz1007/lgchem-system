import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Ban,
  Download,
  Edit3,
  FileText,
  Headset,
  Plus,
  Save,
  X,
} from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import { DepartmentEditModal } from '@/components/departments/department-edit-modal';
import { ActivityTimeline } from '@/components/common/activity-timeline';
import {
  AFTER_SALES_CONFIG,
  computeAfterSalesKpis,
  computeAfterSalesRowBadges,
  normalizeAfterSalesDivision,
} from '@/config/after-sales-config';
import {
  createDepartmentRecord,
  exportDepartmentRecordsCsv,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';

function syncTicketStatusToCustomerOrder(record, nextStatus) {
  const orderRef = String(record?.metadata?.orderRef || '').trim();
  if (!orderRef) return;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ORDERS);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;

    let changed = false;
    const nextOrders = parsed.map((order) => {
      if (order?.referenceNo !== orderRef) return order;
      changed = true;
      const normalizedDiv = normalizeAfterSalesDivision(record.division);
      const shouldCompleteOrder =
        nextStatus === 'Completed' &&
        (normalizedDiv === 'Refilling, Repairs & Maintenance' ||
          normalizedDiv === 'Installation & Training') &&
        ['Processing', 'Order Placed', 'Service Requested'].includes(
          order.status
        );

      return {
        ...order,
        ...(shouldCompleteOrder ? { status: 'Delivered' } : {}),
        ...(order.serviceRequest
          ? {
              serviceRequest: {
                ...order.serviceRequest,
                status: nextStatus,
              },
            }
          : {}),
      };
    });

    if (changed) {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_ORDERS,
        JSON.stringify(nextOrders)
      );
    }
  } catch {
    // Non-blocking sync to Customer Portal
  }
}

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
    AFTER_SALES_CONFIG['Help Desk & Inquiries'];

  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [search, setSearch] = useState('');
  const [requestTypeFilter, setRequestTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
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
    setRequestTypeFilter('all');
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

  const loadDivisionRecords = useCallback(() => {
    let active = true;
    setLoadingRecords(true);
    listDepartmentRecords('after-sales')
      .then(async (data) => {
        if (!active) return;
        const list = (Array.isArray(data) ? data : []).filter(
          (rec) => normalizeAfterSalesDivision(rec.division) === divisionTitle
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

    return () => {
      active = false;
    };
  }, [divisionTitle, config]);

  useEffect(() => {
    const cancel = loadDivisionRecords();

    function handleStorageSync(event) {
      if (event.key === STORAGE_KEYS.DEPARTMENT_RECORDS) {
        loadDivisionRecords();
      }
    }

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', loadDivisionRecords);
    return () => {
      cancel();
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', loadDivisionRecords);
    };
  }, [loadDivisionRecords]);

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
      const catLower = String(rec.category || '').toLowerCase();
      const matchesRequestType =
        requestTypeFilter === 'all' ||
        (requestTypeFilter === 'Warranty Claim' &&
          (catLower.includes('warranty') || catLower.includes('defect'))) ||
        (requestTypeFilter === 'Return' &&
          (catLower === 'return' ||
            catLower.includes('refund') ||
            catLower.includes('transit damage'))) ||
        (requestTypeFilter === 'Exchange / Replacement' &&
          (catLower.includes('exchange') ||
            catLower.includes('replacement') ||
            catLower.includes('swap') ||
            catLower.includes('variant')));
      const matchesStatus =
        statusFilter === 'all' || rec.status === statusFilter;
      const matchesPriority =
        priorityFilter === 'all' ||
        (rec.metadata?.priority || 'Medium') === priorityFilter;
      return (
        matchesSearch &&
        matchesRequestType &&
        matchesStatus &&
        matchesPriority
      );
    });
  }, [records, search, requestTypeFilter, statusFilter, priorityFilter]);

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
        ...(meta.followUpFeedback
          ? { followUpFeedback: meta.followUpFeedback }
          : {}),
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
          syncTicketStatusToCustomerOrder(updated, updated.status);
        }
      } else {
        const created = await createDepartmentRecord('after-sales', payload);
        setRecords((prev) => [created, ...prev]);
        syncTicketStatusToCustomerOrder(created, created.status);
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
      syncTicketStatusToCustomerOrder(updated, nextStatus);
    }
  }

  async function handleConfirmCancel(event) {
    event.preventDefault();
    if (!cancelTarget || saving) return;
    setSaving(true);
    try {
      const reasonText = cancelReason.trim();
      const updatedNotes = reasonText
        ? `${cancelTarget.notes ? `${cancelTarget.notes} | ` : ''}Cancelled: ${reasonText}`
        : cancelTarget.notes || '';
      const updated = await updateDepartmentRecord('after-sales', cancelTarget.id, {
        status: 'Cancelled',
        notes: updatedNotes,
      });
      if (updated) {
        setRecords((prev) =>
          prev.map((item) => (item.id === cancelTarget.id ? updated : item))
        );
        syncTicketStatusToCustomerOrder(updated, 'Cancelled');
      }
      if (editingId === cancelTarget.id) resetForm();
      setCancelTarget(null);
      setCancelReason('');
    } finally {
      setSaving(false);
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
            {config.requestTypeFilters && (
              <div
                style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
                role="group"
                aria-label="Filter by request type"
              >
                {config.requestTypeFilters.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`dept-btn${
                      requestTypeFilter === tab.key ? '' : ' dept-btn-soft'
                    }`}
                    onClick={() => setRequestTypeFilter(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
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
                    const rowStatuses = config.statuses.includes(rec.status)
                      ? config.statuses
                      : [...config.statuses, rec.status];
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
                          {rec.status === 'Cancelled' || rec.status === 'Closed' ? (
                            <span
                              className="dept-status-select"
                              data-tone={
                                rec.status === 'Cancelled'
                                  ? 'danger'
                                  : config.statusTones[rec.status] || 'neutral'
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                paddingRight: 10,
                                backgroundImage: 'none',
                                cursor: 'default',
                              }}
                            >
                              {rec.status}
                            </span>
                          ) : (
                            <select
                              className="dept-status-select"
                              data-tone={config.statusTones[rec.status] || 'neutral'}
                              aria-label={`Status for ${rec.title}`}
                              value={rec.status}
                              onChange={(e) =>
                                handleStatusChange(rec.id, e.target.value)
                              }
                            >
                              {rowStatuses.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="dept-btn dept-btn-soft"
                              onClick={() => handleStartEdit(rec)}
                              aria-label={`Edit ${rec.title}`}
                              title="Edit ticket"
                            >
                              <Edit3 size={14} aria-hidden="true" />
                            </button>
                            {rec.status !== 'Cancelled' &&
                              rec.status !== 'Completed' &&
                              rec.status !== 'Closed' && (
                                <button
                                  type="button"
                                  className="dept-btn dept-btn-danger"
                                  onClick={() => {
                                    setCancelTarget(rec);
                                    setCancelReason('');
                                  }}
                                  aria-label={`Cancel ${rec.title}`}
                                  title="Cancel ticket"
                                >
                                  <Ban size={14} aria-hidden="true" />
                                </button>
                              )}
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
        isOpen={Boolean(cancelTarget)}
        title={`Cancel ${config.entityLabel}`}
        referenceNo={cancelTarget?.referenceNo || cancelTarget?.id || ''}
        onClose={() => {
          setCancelTarget(null);
          setCancelReason('');
        }}
        onSubmit={handleConfirmCancel}
        saving={saving}
        saveLabel="Confirm Cancel"
        savingLabel="Cancelling..."
      >
        <p style={{ margin: '0 0 12px', fontSize: 13 }}>
          Cancel <strong>{cancelTarget?.title}</strong>? This preserves the
          audit record and marks any linked customer request as Cancelled.
        </p>
        <div className="dept-field">
          <label htmlFor="as-cancel-reason">Cancellation Reason (Optional)</label>
          <input
            id="as-cancel-reason"
            type="text"
            placeholder="e.g. Duplicate ticket, rescheduled by customer, or resolved offline"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </DepartmentEditModal>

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
        <ActivityTimeline
          refs={[referenceNo, meta.orderRef]}
          title="Ticket & Order Activity Timeline"
        />
      </DepartmentEditModal>
    </DashboardView>
  );
}
