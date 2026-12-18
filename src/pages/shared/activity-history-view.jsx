import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Download, RefreshCw } from 'lucide-react';
import { DashboardView } from '@/pages/shared/dashboard-view';
import {
  exportActivityLogsCsv,
  listActivityLogs,
} from '@/services/activity-log-service';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import '@/styles/pages/department-modules.css';
import '@/styles/pages/activity-history.css';

const ACTION_OPTIONS = [
  'all',
  'CREATED',
  'STATUS_CHANGED',
  'PAYMENT_SUBMITTED',
  'EMAILED',
  'APPROVED',
  'RECONCILED',
  'CANCELLED',
  'VOIDED',
];

const DEPARTMENT_OPTIONS = [
  { value: 'all', label: 'All Departments' },
  { value: 'sales', label: 'Sales' },
  { value: 'accounting', label: 'Accounting' },
  { value: 'after_sales', label: 'After-Sales' },
  { value: 'credit', label: 'Credit & Collection' },
  { value: 'customer', label: 'Customer' },
  { value: 'admin', label: 'Admin' },
];

const ACTION_TONES = {
  CREATED: 'info',
  STATUS_CHANGED: 'warning',
  PAYMENT_SUBMITTED: 'info',
  RECONCILED: 'success',
  PAID: 'success',
  APPROVED: 'success',
  EMAILED: 'info',
  CANCELLED: 'danger',
  VOIDED: 'danger',
};

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ActivityHistoryView({
  portalName = 'Administration',
  department = 'all',
  allowDepartmentFilter = false,
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState(
    allowDepartmentFilter ? 'all' : department
  );

  const loadLogs = useCallback(() => {
    let active = true;
    setLoading(true);
    listActivityLogs({
      department: allowDepartmentFilter ? deptFilter : department,
      action: actionFilter,
    })
      .then((data) => {
        if (active) setLogs(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setLogs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [allowDepartmentFilter, deptFilter, department, actionFilter]);

  useEffect(() => {
    const cancel = loadLogs();
    function onStorage(event) {
      if (event.key === STORAGE_KEYS.ACTIVITY_LOGS) loadLogs();
    }
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', loadLogs);
    return () => {
      cancel();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', loadLogs);
    };
  }, [loadLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((log) =>
      [
        log.entityRef,
        log.orderRef,
        log.summary,
        log.actorName,
        log.department,
        log.action,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [logs, search]);

  return (
    <DashboardView
      portalSubtitle={`${portalName} — Activity History`}
      canManageAnnouncements={false}
    >
      <div className="dept-module">
        <section className="dept-card" aria-label="Activity History">
          <div className="dept-header">
            <h3>
              <Clock size={18} aria-hidden="true" /> Activity History
            </h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                onClick={loadLogs}
              >
                <RefreshCw size={14} aria-hidden="true" /> Refresh
              </button>
              <button
                type="button"
                className="dept-btn dept-btn-soft"
                disabled={filtered.length === 0}
                onClick={() =>
                  exportActivityLogsCsv(
                    filtered,
                    `lgchem-activity-${allowDepartmentFilter ? deptFilter : department}`
                  )
                }
              >
                <Download size={14} aria-hidden="true" /> Export CSV
              </button>
            </div>
          </div>

          <div className="dept-toolbar">
            <input
              type="search"
              placeholder="Search ref (ORD, INV, Q, RPL), summary, or actor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: 1, minWidth: 220 }}
            />
            {allowDepartmentFilter && (
              <select
                aria-label="Filter by department"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                {DEPARTMENT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Filter by action"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'all' ? 'All Actions' : opt.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="dept-table-wrap">
            <table className="dept-table act-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action</th>
                  <th>Reference</th>
                  <th>Summary</th>
                  <th>Actor</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5}>
                      Loading activity history...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      No activity records yet. Actions across orders, invoices,
                      quotations, and service tickets appear here automatically.
                    </td>
                  </tr>
                ) : (
                  filtered.map((log) => (
                    <tr key={log.id}>
                      <td className="act-col-time">
                        {formatDateTime(log.createdAt)}
                        {allowDepartmentFilter && (
                          <div className="act-sub-ref">
                            <span className="act-dept-tag">
                              {String(log.department || '').replace(/_/g, ' ')}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="act-col-action">
                        <span
                          className="act-badge"
                          data-tone={ACTION_TONES[log.action] || 'neutral'}
                        >
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="act-col-ref">
                        <strong>{log.entityRef}</strong>
                        {log.orderRef && log.orderRef !== log.entityRef && (
                          <div className="act-sub-ref">Order: {log.orderRef}</div>
                        )}
                      </td>
                      <td className="act-col-summary">
                        <div>{log.summary}</div>
                        {log.oldValue && log.newValue && (
                          <div className="act-diff">
                            {String(log.oldValue)} → {String(log.newValue)}
                          </div>
                        )}
                      </td>
                      <td className="act-col-actor">
                        <strong>{log.actorName}</strong>
                        <div className="act-sub-ref">{log.actorRole}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardView>
  );
}
