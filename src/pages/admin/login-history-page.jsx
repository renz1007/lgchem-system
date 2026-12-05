import { useMemo, useState } from 'react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/admin-modules.css';

function loadHistory() {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.LOGIN_HISTORY) || '[]'
    );
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item === 'object')
      : [];
  } catch {
    return [];
  }
}

function normalizeRole(role) {
  const value = String(role || 'Employee').trim().toLowerCase();
  const map = {
    administrator: 'Administrator',
    admin: 'Administrator',
    manager: 'Manager',
    staff: 'Staff',
    employee: 'Employee',
  };
  return (
    map[value] ||
    (value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Employee')
  );
}

export function LoginHistoryPage() {
  const [records, setRecords] = useState(loadHistory);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');

  const activeSessions = useMemo(() => {
    const latestBySession = new Map();
    records.forEach((rec) => {
      if (!rec.sessionId) return;
      const old = latestBySession.get(rec.sessionId);
      if (!old || Number(rec.timestamp || 0) > Number(old.timestamp || 0)) {
        latestBySession.set(rec.sessionId, rec);
      }
    });
    return [...latestBySession.values()].filter((r) => r.action === 'LOGIN')
      .length;
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records
      .filter((rec) => {
        const haystack = [
          rec.name,
          rec.username,
          rec.email,
          rec.accountId,
          rec.sessionId,
        ]
          .join(' ')
          .toLowerCase();
        return (
          (!q || haystack.includes(q)) &&
          (roleFilter === 'all' || normalizeRole(rec.role) === roleFilter) &&
          (actionFilter === 'all' || rec.action === actionFilter)
        );
      })
      .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
  }, [records, search, roleFilter, actionFilter]);

  function handleClearHistory() {
    if (!window.confirm('Clear all saved login/logout history records?')) return;
    try {
      localStorage.setItem(STORAGE_KEYS.LOGIN_HISTORY, JSON.stringify([]));
      setRecords([]);
    } catch {
      window.alert('Unable to clear history.');
    }
  }

  const loginCount = records.filter((r) => r.action === 'LOGIN').length;
  const logoutCount = records.filter((r) => r.action === 'LOGOUT').length;

  return (
    <div className="dashboard-view admin-module">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGChem TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>Administration — Login &amp; Logout Audit History</p>
          </section>

          <div className="am-summary-grid">
            <div className="am-summary-card">
              <small>TOTAL LOGINS</small>
              <h2>{loginCount}</h2>
            </div>
            <div className="am-summary-card">
              <small>TOTAL LOGOUTS</small>
              <h2>{logoutCount}</h2>
            </div>
            <div className="am-summary-card">
              <small>ACTIVE SESSIONS</small>
              <h2>{activeSessions}</h2>
            </div>
          </div>

          <section className="am-card">
            <h3>
              <i className="fa-solid fa-clock-rotate-left" /> Session Activity
              Log
            </h3>
            <p className="am-muted">
              Tracks user sign-in and sign-out events stored in{' '}
              <code>{STORAGE_KEYS.LOGIN_HISTORY}</code>.
            </p>

            <div className="am-toolbar">
              <input
                type="search"
                placeholder="Search name, username, email, or session ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="all">All Roles</option>
                <option value="Administrator">Administrator</option>
                <option value="Manager">Manager</option>
                <option value="Staff">Staff</option>
                <option value="Employee">Employee</option>
              </select>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
              >
                <option value="all">All Actions</option>
                <option value="LOGIN">LOGIN</option>
                <option value="LOGOUT">LOGOUT</option>
              </select>
              <button
                type="button"
                className="am-btn am-btn-soft"
                onClick={() => setRecords(loadHistory())}
              >
                <i className="fa-solid fa-rotate" /> Refresh
              </button>
              {records.length > 0 && (
                <button
                  type="button"
                  className="am-btn am-btn-danger"
                  onClick={handleClearHistory}
                >
                  Clear Log
                </button>
              )}
            </div>

            <div className="am-table-wrap">
              <table className="am-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Action</th>
                    <th>Date &amp; Time (PH)</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="am-empty">
                        No login or logout history recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((rec) => (
                      <tr key={rec.id || `${rec.sessionId}-${rec.timestamp}`}>
                        <td>
                          <strong>{rec.name || 'Unknown Account'}</strong>
                          {rec.email && (
                            <div
                              style={{
                                fontSize: 11,
                                color: 'var(--color-text-muted)',
                              }}
                            >
                              {rec.email}
                            </div>
                          )}
                        </td>
                        <td>{rec.username || '—'}</td>
                        <td>
                          <span className="am-badge">
                            {normalizeRole(rec.role)}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`am-badge am-badge--${String(rec.action || '').toLowerCase()}`}
                          >
                            {rec.action || '—'}
                          </span>
                        </td>
                        <td>{rec.dateTime || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <PortalWidgetsSidebar />
      </div>
    </div>
  );
}
