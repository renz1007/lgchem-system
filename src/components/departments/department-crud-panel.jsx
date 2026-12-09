import { useMemo, useState } from 'react';
import {
  Database,
  Download,
  Edit3,
  Plug,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEPARTMENT_SCHEMAS,
  createDepartmentRecord,
  deleteDepartmentRecord,
  exportDepartmentRecordsCsv,
  updateDepartmentRecord,
} from '@/services/department-records-service';
import { isApiConfigured } from '@/services/api-client';

function formatAmount(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

const STATUS_TONE_MAP = {
  Posted: 'success',
  Reconciled: 'info',
  Approved: 'success',
  'Closed Won': 'success',
  Completed: 'success',
  Collected: 'success',
  'Pending Review': 'warning',
  Quoted: 'warning',
  'In Progress': 'warning',
  Scheduled: 'warning',
  Pending: 'warning',
  'Follow-Up Sent': 'warning',
  'Partial Paid': 'warning',
  Void: 'danger',
  'Closed Lost': 'danger',
  Overdue: 'danger',
};

function getStatusTone(status) {
  return STATUS_TONE_MAP[status] || 'neutral';
}

export function DepartmentCrudPanel({
  portalKey,
  divisionTitle = null,
  records,
  onRecordsChange,
}) {
  const schema = DEPARTMENT_SCHEMAS[portalKey] || DEPARTMENT_SCHEMAS.accounting;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Create / Edit form state
  const [title, setTitle] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [category, setCategory] = useState(schema.categories[0]);
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState(schema.statuses[0]);
  const [recordDate, setRecordDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      const hay = [rec.title, rec.referenceNo, rec.category, rec.division, rec.notes]
        .join(' ')
        .toLowerCase();
      return (
        (!q || hay.includes(q)) &&
        (statusFilter === 'all' || rec.status === statusFilter)
      );
    });
  }, [records, search, statusFilter]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setReferenceNo('');
    setCategory(schema.categories[0]);
    setAmount('');
    setStatus(schema.statuses[0]);
    setRecordDate(new Date().toISOString().slice(0, 10));
    setNotes('');
  }

  function handleStartEdit(rec) {
    setEditingId(rec.id);
    setTitle(rec.title || '');
    setReferenceNo(rec.referenceNo || '');
    setCategory(rec.category || schema.categories[0]);
    setAmount(String(rec.amount ?? ''));
    setStatus(rec.status || schema.statuses[0]);
    setRecordDate(rec.recordDate || new Date().toISOString().slice(0, 10));
    setNotes(rec.notes || '');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const payload = {
        title,
        referenceNo,
        category,
        division: divisionTitle || '',
        amount: Number(amount || 0),
        status,
        recordDate,
        notes,
      };

      if (editingId) {
        const updated = await updateDepartmentRecord(portalKey, editingId, payload);
        if (updated) {
          onRecordsChange(
            records.map((r) => (r.id === editingId ? updated : r))
          );
        }
        resetForm();
        return;
      }

      const created = await createDepartmentRecord(portalKey, payload);
      onRecordsChange([created, ...records]);
      resetForm();
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(id, nextStatus) {
    const updated = await updateDepartmentRecord(portalKey, id, {
      status: nextStatus,
    });
    if (!updated) return;
    onRecordsChange(records.map((r) => (r.id === id ? updated : r)));
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete this ${schema.entityLabel.toLowerCase()}?`)) {
      return;
    }
    await deleteDepartmentRecord(portalKey, id);
    onRecordsChange(records.filter((r) => r.id !== id));
    if (editingId === id) resetForm();
  }

  return (
    <section className="dept-card" aria-label={schema.label}>
      <div className="dept-header">
        <h3>
          <Database size={18} aria-hidden="true" /> {schema.label}
          {divisionTitle ? ` — ${divisionTitle}` : ''}
        </h3>
        <span
          className="dept-mode-badge"
          data-connected={isApiConfigured() ? 'true' : 'false'}
        >
          <Plug size={12} aria-hidden="true" />
          {isApiConfigured() ? 'REST API Connected' : 'Local Demo Store (API-Ready)'}
        </span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="dept-form-grid">
          <div className="dept-field">
            <label htmlFor="deptTitle">Title / Client</label>
            <input
              id="deptTitle"
              type="text"
              placeholder={`New ${schema.entityLabel}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="dept-field">
            <label htmlFor="deptRef">Reference No.</label>
            <input
              id="deptRef"
              type="text"
              placeholder="REF-2026-001"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
            />
          </div>
          <div className="dept-field">
            <label htmlFor="deptCat">Category</label>
            <select
              id="deptCat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {schema.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="dept-field">
            <label htmlFor="deptAmount">Amount (PHP)</label>
            <input
              id="deptAmount"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="dept-field">
            <label htmlFor="deptStatus">Status</label>
            <select
              id="deptStatus"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {schema.statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="dept-field">
            <label htmlFor="deptDate">Date</label>
            <input
              id="deptDate"
              type="date"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
              required
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Optional notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{
              flex: 1,
              minWidth: 200,
              padding: '8px 10px',
              borderRadius: 8,
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-page)',
              color: 'var(--color-text-primary)',
              fontSize: 13,
            }}
          />
          <button type="submit" className="dept-btn" disabled={busy}>
            {editingId ? (
              <>
                <Save size={14} aria-hidden="true" /> Save Changes
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" /> Add {schema.entityLabel}
              </>
            )}
          </button>
          {editingId && (
            <button
              type="button"
              className="dept-btn dept-btn-soft"
              onClick={resetForm}
            >
              <X size={14} aria-hidden="true" /> Cancel
            </button>
          )}
        </div>
      </form>

      <div className="dept-toolbar">
        <input
          type="search"
          placeholder="Search title, reference, or notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: 200 }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {schema.statuses.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="dept-btn dept-btn-soft"
          onClick={() => exportDepartmentRecordsCsv(portalKey, filtered)}
        >
          <Download size={14} aria-hidden="true" /> Export CSV
        </button>
      </div>

      <div className="dept-table-wrap">
        <table className="dept-table">
          <thead>
            <tr>
              <th>Ref #</th>
              <th>Title</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="dept-empty">
                  No matching {schema.entityLabel.toLowerCase()}s found.
                </td>
              </tr>
            ) : (
              filtered.map((rec) => (
                <tr key={rec.id}>
                  <td>{rec.referenceNo || '—'}</td>
                  <td>
                    <strong>{rec.title}</strong>
                    {rec.notes && (
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                        {rec.notes}
                      </div>
                    )}
                  </td>
                  <td>{rec.category}</td>
                  <td>{formatAmount(rec.amount)}</td>
                  <td>{rec.recordDate}</td>
                  <td>
                    <select
                      className="dept-status-select"
                      data-tone={getStatusTone(rec.status)}
                      aria-label={`Status for ${rec.title}`}
                      value={rec.status}
                      onChange={(e) => handleStatusChange(rec.id, e.target.value)}
                    >
                      {schema.statuses.map((st) => (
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
  );
}
