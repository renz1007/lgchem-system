import { useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { normalizeRole } from '@/utils/auth-session';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/admin-modules.css';

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrator' },
  { value: 'accounting', label: 'Accounting' },
  { value: 'sales', label: 'Sales' },
  { value: 'aftersales', label: 'After-Sales' },
  { value: 'credit', label: 'Credit & Collection' },
  { value: 'customer', label: 'Customer' },
];
const INTERNAL_ROLE_OPTIONS = ROLE_OPTIONS.filter((r) => r.value !== 'customer');

function isCustomerAccount(account) {
  return normalizeRole(account?.role) === 'customer';
}

const VALID_STATUSES = ['Active', 'Pending', 'Deactivated'];

const DEFAULT_SYSTEM_ACCOUNTS = [
  {
    id: 'seed-admin',
    fullName: 'System Administrator',
    username: 'admin',
    email: 'admin@lgchemt.com.ph',
    role: 'admin',
    status: 'Active',
    dateCreated: 'System Default',
  },
  {
    id: 'seed-accounting',
    fullName: 'Accounting Department',
    username: 'accounting',
    email: 'accounting@lgchemt.com.ph',
    role: 'accounting',
    status: 'Active',
    dateCreated: 'System Default',
  },
  {
    id: 'seed-sales',
    fullName: 'Sales Department',
    username: 'sales',
    email: 'sales@lgchemt.com.ph',
    role: 'sales',
    status: 'Active',
    dateCreated: 'System Default',
  },
  {
    id: 'seed-aftersales',
    fullName: 'After-Sales Department',
    username: 'aftersales',
    email: 'aftersales@lgchemt.com.ph',
    role: 'aftersales',
    status: 'Active',
    dateCreated: 'System Default',
  },
  {
    id: 'seed-credit',
    fullName: 'Credit & Collection Department',
    username: 'credit',
    email: 'credit@lgchemt.com.ph',
    role: 'credit',
    status: 'Active',
    dateCreated: 'System Default',
  },
  {
    id: 'seed-customer',
    fullName: 'LGChem Demo Customer',
    username: 'customer',
    email: 'customer@lgchem.com.ph',
    role: 'customer',
    status: 'Active',
    dateCreated: 'System Default',
  },
];

function loadJsonArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((a) => a && typeof a === 'object');
  } catch {
    return [];
  }
}

function loadAllAccounts() {
  let rawAdmin = loadJsonArray(STORAGE_KEYS.USER_ACCOUNTS);
  if (rawAdmin.length === 0) {
    rawAdmin = DEFAULT_SYSTEM_ACCOUNTS;
    try {
      localStorage.setItem(STORAGE_KEYS.USER_ACCOUNTS, JSON.stringify(rawAdmin));
    } catch {
      // Ignore storage quota errors
    }
  }

  const adminManaged = rawAdmin.map((a) => ({
    ...a,
    _source: 'admin',
  }));
  const seenKeys = new Set(
    adminManaged
      .flatMap((a) => [a.username, a.email])
      .filter(Boolean)
      .map((v) => String(v).trim().toLowerCase())
  );

  const selfRegistered = loadJsonArray(STORAGE_KEYS.ACCOUNTS)
    .filter((a) => {
      const u = String(a.username || '').trim().toLowerCase();
      const e = String(a.email || '').trim().toLowerCase();
      return !seenKeys.has(u) && !seenKeys.has(e);
    })
    .map((a, idx) => ({
      id: a.id || `signup-${a.username || idx}`,
      fullName: a.fullName || a.name || a.username || 'User',
      username: a.username || '',
      email: a.email || '',
      password: a.password || '',
      role: normalizeRole(a.role),
      status: a.status || (normalizeRole(a.role) === 'user' ? 'Pending' : 'Active'),
      dateCreated: a.dateCreated || 'Self-Registered',
      _source: 'signup',
    }));

  selfRegistered.forEach((a) => {
    if (a.username) seenKeys.add(String(a.username).trim().toLowerCase());
    if (a.email) seenKeys.add(String(a.email).trim().toLowerCase());
  });

  const storefrontCustomers = loadJsonArray(STORAGE_KEYS.CUSTOMER_ACCOUNTS)
    .filter((a) => {
      const u = String(a.username || '').trim().toLowerCase();
      const e = String(a.email || '').trim().toLowerCase();
      return (!u || !seenKeys.has(u)) && (!e || !seenKeys.has(e));
    })
    .map((a, idx) => ({
      id: a.id || `customer-${a.email || idx}`,
      fullName: a.fullName || a.name || a.username || 'Customer',
      username: a.username || a.email || '',
      email: a.email || '',
      password: a.password || '',
      role: 'customer',
      status: a.status || 'Active',
      dateCreated: a.dateCreated || 'Customer Sign-Up',
      _source: 'customer',
    }));

  return [...adminManaged, ...selfRegistered, ...storefrontCustomers];
}

export function AccessAccountsPage() {
  const [accounts, setAccounts] = useState(loadAllAccounts);
  const [activeTab, setActiveTab] = useState('internal');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('sales');
  const [status, setStatus] = useState('Active');

  const refreshAccounts = useCallback(() => {
    setAccounts(loadAllAccounts());
  }, []);

  useEffect(() => {
    function handleStorageSync(event) {
      if (
        !event.key ||
        event.key === STORAGE_KEYS.USER_ACCOUNTS ||
        event.key === STORAGE_KEYS.ACCOUNTS ||
        event.key === STORAGE_KEYS.CUSTOMER_ACCOUNTS
      ) {
        refreshAccounts();
      }
    }

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', refreshAccounts);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', refreshAccounts);
    };
  }, [refreshAccounts]);

  function persist(nextAll) {
    try {
      const adminRows = nextAll
        .filter((a) => a._source !== 'signup' && a._source !== 'customer')
        .map(({ _source, ...rest }) => rest);
      const signupRows = nextAll
        .filter((a) => a._source === 'signup')
        .map(({ _source, fullName: fn, ...rest }) => ({
          ...rest,
          name: fn,
        }));
      const customerRows = nextAll
        .filter((a) => a._source === 'customer')
        .map(({ _source, fullName: fn, ...rest }) => ({
          ...rest,
          name: fn,
        }));
      localStorage.setItem(STORAGE_KEYS.USER_ACCOUNTS, JSON.stringify(adminRows));
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(signupRows));
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_ACCOUNTS,
        JSON.stringify(customerRows)
      );
      setAccounts(nextAll);
    } catch {
      window.alert('Unable to save account information.');
    }
  }

  function handleCreate(event) {
    event.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedUser = username.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName || !trimmedUser || !trimmedEmail || password.length < 8) {
      window.alert(
        'Please complete all fields (password must be at least 8 characters).'
      );
      return;
    }

    const duplicate = accounts.some(
      (a) =>
        String(a.username || '').toLowerCase() === trimmedUser.toLowerCase() ||
        String(a.email || '').toLowerCase() === trimmedEmail
    );
    if (duplicate) {
      window.alert('Username or email is already registered.');
      return;
    }

    const entry = {
      id: window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `account-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      fullName: trimmedName,
      username: trimmedUser,
      email: trimmedEmail,
      password,
      role,
      status,
      dateCreated: new Date().toLocaleDateString('en-PH', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      _source: 'admin',
    };

    persist([entry, ...accounts]);
    setFullName('');
    setUsername('');
    setEmail('');
    setPassword('');
    setRole('sales');
    setStatus('Active');
  }

  function handleRoleChange(id, nextRole) {
    persist(
      accounts.map((a) => {
        if (a.id !== id) return a;
        return {
          ...a,
          role: nextRole,
          status: a.status === 'Pending' ? 'Active' : a.status,
        };
      })
    );
  }

  function handleToggleStatus(id) {
    persist(
      accounts.map((a) => {
        if (a.id !== id) return a;
        const nextStatus = a.status === 'Active' ? 'Deactivated' : 'Active';
        return { ...a, status: nextStatus };
      })
    );
  }

  function handleDelete(id) {
    if (!window.confirm('Delete this user account?')) return;
    persist(accounts.filter((a) => a.id !== id));
  }

  const internalCount = useMemo(
    () => accounts.filter((a) => !isCustomerAccount(a)).length,
    [accounts]
  );
  const customerCount = accounts.length - internalCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      const inTab =
        activeTab === 'customer' ? isCustomerAccount(a) : !isCustomerAccount(a);
      if (!inTab) return false;
      const text = [a.fullName, a.username, a.email, a.role]
        .join(' ')
        .toLowerCase();
      return (
        (!q || text.includes(q)) &&
        (activeTab === 'customer' ||
          roleFilter === 'all' ||
          normalizeRole(a.role) === roleFilter) &&
        (statusFilter === 'all' || a.status === statusFilter)
      );
    });
  }, [accounts, activeTab, search, roleFilter, statusFilter]);

  const activeCount = accounts.filter((a) => a.status === 'Active').length;
  const pendingCount = accounts.filter((a) => a.status === 'Pending').length;

  return (
    <div className="dashboard-view admin-module">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGCHEM TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>Administration — Create &amp; Manage Access Accounts</p>
          </section>

          <div className="am-summary-grid">
            <div className="am-summary-card">
              <small>TOTAL ACCOUNTS</small>
              <h2>{accounts.length}</h2>
            </div>
            <div className="am-summary-card">
              <small>ACTIVE ACCOUNTS</small>
              <h2>{activeCount}</h2>
            </div>
            <div className="am-summary-card">
              <small>PENDING APPROVAL</small>
              <h2>{pendingCount}</h2>
            </div>
          </div>

          <section className="am-card">
            <h3>
              <i className="fa-solid fa-user-plus" /> Create Account
            </h3>
            <p className="am-muted">
              Register a new system user account and assign a role.
            </p>
            <form onSubmit={handleCreate}>
              <div className="am-form-grid">
                <div className="am-field">
                  <label htmlFor="accFullName">Full Name</label>
                  <input
                    id="accFullName"
                    type="text"
                    placeholder="Juan Dela Cruz"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="accUsername">Username</label>
                  <input
                    id="accUsername"
                    type="text"
                    placeholder="jdelacruz"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="accEmail">Email Address</label>
                  <input
                    id="accEmail"
                    type="email"
                    placeholder="name@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="accPassword">Initial Password</label>
                  <input
                    id="accPassword"
                    type="password"
                    placeholder="At least 8 characters"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="accRole">Portal Role</label>
                  <select
                    id="accRole"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="am-field">
                  <label htmlFor="accStatus">Initial Status</label>
                  <select
                    id="accStatus"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {VALID_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="am-actions">
                <button type="submit" className="am-btn">
                  <i className="fa-solid fa-plus" /> Create Account
                </button>
              </div>
            </form>
          </section>

          <section className="am-card">
            <h3>
              <i className="fa-solid fa-user-shield" /> Access Accounts Directory
            </h3>
            <p className="am-muted">
              Manage Internal Staff and Customer Accounts separately. Deactivating an
              account blocks login; credit holds only restrict Net 30 / 50-50 checkout.
            </p>

            <div className="am-tabs" role="tablist" aria-label="Account directory tabs">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'internal'}
                className={`am-tab${activeTab === 'internal' ? ' active' : ''}`}
                onClick={() => {
                  setActiveTab('internal');
                  setRoleFilter('all');
                }}
              >
                <i className="fa-solid fa-user-tie" aria-hidden="true" /> Internal
                Staff ({internalCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'customer'}
                className={`am-tab${activeTab === 'customer' ? ' active' : ''}`}
                onClick={() => {
                  setActiveTab('customer');
                  setRoleFilter('all');
                }}
              >
                <i className="fa-solid fa-users" aria-hidden="true" /> Customer
                Accounts ({customerCount})
              </button>
            </div>

            <div className="am-toolbar">
              <input
                type="search"
                placeholder="Search name, username, or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {activeTab === 'internal' && (
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">All Internal Roles</option>
                  {INTERNAL_ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                {VALID_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="am-table-wrap">
              <table className="am-table">
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="am-empty">
                        No matching user accounts found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((acc) => (
                      <tr key={acc.id}>
                        <td>
                          <strong>{acc.fullName}</strong>
                        </td>
                        <td>{acc.username}</td>
                        <td>{acc.email}</td>
                        <td>
                          <select
                            aria-label={`Role for ${acc.username}`}
                            value={normalizeRole(acc.role)}
                            onChange={(e) =>
                              handleRoleChange(acc.id, e.target.value)
                            }
                          >
                            {normalizeRole(acc.role) === 'user' && (
                              <option value="user">Pending Role</option>
                            )}
                            {ROLE_OPTIONS.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <span
                            className={`am-badge am-badge--${String(acc.status || 'pending').toLowerCase()}`}
                          >
                            {acc.status}
                          </span>
                        </td>
                        <td>{acc.dateCreated || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="am-btn am-btn-soft"
                              onClick={() => handleToggleStatus(acc.id)}
                            >
                              {acc.status === 'Active' ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              className="am-btn am-btn-danger"
                              onClick={() => handleDelete(acc.id)}
                            >
                              <i className="fa-solid fa-trash" />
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

        <PortalWidgetsSidebar />
      </div>
    </div>
  );
}
