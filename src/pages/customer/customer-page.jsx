import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Globe,
  LogOut,
  Moon,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { useTheme } from '@/hooks/use-theme';
import {
  clearCurrentUser,
  getCurrentUser,
  recordAuthEvent,
} from '@/utils/auth-session';
import {
  hydrateCustomerOrdersSync,
  listCustomerOrders,
} from '@/services/customer-orders-service';
import { formatPhp } from '@/pages/customer/customer-exports';
import { CustomerOrderRow } from '@/pages/customer/customer-order-row';
import { CustomerAccountSection } from '@/pages/customer/customer-account-section';
import { CustomerQuotationsSection } from '@/pages/customer/customer-quotations-section';
import { CustomerQuickOrderModal } from '@/pages/customer/customer-quick-order-modal';
import '@/styles/pages/customer.css';

const ACTIVE_PREVIEW_LIMIT = 5;
const DISCLOSURE_STEP = 5;

function isOrderActive(order) {
  if (!order) return false;
  if (order.status === 'Processing' || order.status === 'Order Placed') {
    return true;
  }
  return (
    String(order.referenceNo || '').startsWith('RFL-') &&
    order.status === 'Service Requested'
  );
}

function readCustomer() {
  try {
    return (
      JSON.parse(
        localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION) || 'null'
      ) ||
      JSON.parse(sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null')
    );
  } catch {
    return null;
  }
}

function readCartCount() {
  try {
    const items = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.STORE_CART) || '[]'
    );
    return Array.isArray(items)
      ? items.reduce((sum, item) => sum + Number(item.qty || 0), 0)
      : 0;
  } catch {
    return 0;
  }
}

export function CustomerPage({ section = 'home' }) {
  const isAccount = section === 'account' || section === 'referrals';
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [customer, setCustomer] = useState(readCustomer);
  const [cartCount, setCartCount] = useState(readCartCount);
  const [orders, setOrders] = useState(() => listCustomerOrders(readCustomer()));

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeExtra, setActiveExtra] = useState(0);
  const [pastExtra, setPastExtra] = useState(0);
  const [copiedRef, setCopiedRef] = useState('');
  const [activeOrder, setActiveOrder] = useState(null);
  const [notices, setNotices] = useState([]);
  const noticeTimersRef = useRef(new Map());

  const dismissNotice = useCallback((id) => {
    const timer = noticeTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      noticeTimersRef.current.delete(id);
    }
    setNotices((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showNotice = useCallback(
    (message) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
      setNotices((prev) => [...prev.slice(-4), { id, message }]);
      const timer = window.setTimeout(() => {
        noticeTimersRef.current.delete(id);
        setNotices((prev) => prev.filter((item) => item.id !== id));
      }, 5000);
      noticeTimersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const timers = noticeTimersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const refreshSyncedOrders = useCallback((targetCustomer) => {
    const base = listCustomerOrders(targetCustomer);
    setOrders(base);
    hydrateCustomerOrdersSync(base)
      .then((hydrated) => {
        setOrders(hydrated);
      })
      .catch(() => {
        // Keep base orders if sync read fails
      });
  }, []);

  useEffect(() => {
    refreshSyncedOrders(customer);
  }, [customer, refreshSyncedOrders]);

  useEffect(() => {
    function handleStorageSync(event) {
      if (event.key === STORAGE_KEYS.STORE_CART) {
        setCartCount(readCartCount());
      } else if (
        event.key === STORAGE_KEYS.CUSTOMER_ORDERS ||
        event.key === STORAGE_KEYS.DEPARTMENT_RECORDS
      ) {
        refreshSyncedOrders(readCustomer());
      } else if (
        event.key === STORAGE_KEYS.CUSTOMER_SESSION ||
        event.key === STORAGE_KEYS.ACTIVE_SESSION
      ) {
        const nextCustomer = readCustomer();
        setCustomer(nextCustomer);
        refreshSyncedOrders(nextCustomer);
      }
    }

    function handleFocus() {
      refreshSyncedOrders(readCustomer());
    }

    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshSyncedOrders]);

  function handleLogout() {
    const currentUser = getCurrentUser();
    if (currentUser) {
      recordAuthEvent('LOGOUT', currentUser);
    }
    clearCurrentUser();
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
    } catch {
      // Ignore storage errors
    }
    navigate('/customer/login', { replace: true });
  }

  function handleCopyOrderRef(refNo) {
    navigator.clipboard?.writeText(refNo).catch(() => {});
    setCopiedRef(refNo);
    window.setTimeout(() => {
      setCopiedRef((prev) => (prev === refNo ? '' : prev));
    }, 1800);
  }

  const activeOrders = useMemo(
    () =>
      orders
        .filter((o) => isOrderActive(o))
        .sort((a, b) =>
          String(b.orderDate || '').localeCompare(String(a.orderDate || ''))
        ),
    [orders]
  );

  const visibleActiveOrders = useMemo(
    () => activeOrders.slice(0, ACTIVE_PREVIEW_LIMIT + activeExtra),
    [activeOrders, activeExtra]
  );
  const remainingActive = Math.max(
    0,
    activeOrders.length - visibleActiveOrders.length
  );

  const allPastOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (isOrderActive(order)) return false;
        const itemsText = (order.items || [])
          .map((i) => i.name)
          .join(' ')
          .toLowerCase();
        const matchesSearch =
          !q ||
          order.referenceNo.toLowerCase().includes(q) ||
          itemsText.includes(q);
        const matchesStatus =
          statusFilter === 'all' || order.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) =>
        String(b.orderDate || '').localeCompare(String(a.orderDate || ''))
      );
  }, [orders, search, statusFilter]);

  const pastCap = activeOrders.length >= 4 ? 2 : 3;

  const pastOrders = useMemo(
    () => allPastOrders.slice(0, pastCap + pastExtra),
    [allPastOrders, pastCap, pastExtra]
  );
  const remainingPast = Math.max(0, allPastOrders.length - pastOrders.length);

  function handleOrderUpdated(updated) {
    setOrders((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    refreshSyncedOrders(customer);
  }

  const totalSpent = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.total || 0), 0),
    [orders]
  );
  const activeCount = useMemo(
    () =>
      orders.filter(
        (o) => !['Delivered', 'Completed', 'Cancelled'].includes(o.status)
      ).length,
    [orders]
  );

  return (
    <div className="customer-portal">
      <div className="customer-portal__shell">
        <header className="customer-portal__header">
          <button
            type="button"
            className="customer-portal__brand"
            title="Scroll back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Logo"
              className="customer-portal__logo"
            />
            <div>
              <strong className="customer-portal__brand-title">
                LGChem Customer Portal
              </strong>
              <span className="customer-portal__brand-sub">
                {customer
                  ? `Signed in as ${customer.name || customer.username}`
                  : 'Guest Preview'}
              </span>
            </div>
          </button>

          <nav className="customer-portal__nav" aria-label="Customer Portal Navigation">
            <div className="cp-nav-tabs">
              <Link
                to="/customer"
                className={`cp-nav-tab${!isAccount ? ' cp-nav-tab--active' : ''}`}
                aria-current={!isAccount ? 'page' : undefined}
                onClick={() => {
                  if (!isAccount) {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
              >
                <Package size={14} aria-hidden="true" /> Overview
              </Link>
              <Link
                to="/customer/account"
                className={`cp-nav-tab${isAccount ? ' cp-nav-tab--active' : ''}`}
                aria-current={isAccount ? 'page' : undefined}
                onClick={() => {
                  if (isAccount) {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
              >
                <User size={14} aria-hidden="true" /> My Account
              </Link>
            </div>

            <span className="cp-nav-divider" aria-hidden="true" />

            <div className="cp-nav-actions">
              <Link
                to="/"
                className="cp-btn cp-btn--site"
                onClick={(e) => {
                  if (
                    activeOrder &&
                    !window.confirm(
                      `You have an open ${activeOrder.referenceNo} form. Leave Customer Portal and go to the Company Site?`
                    )
                  ) {
                    e.preventDefault();
                  }
                }}
              >
                <Globe size={14} aria-hidden="true" /> Company Site
              </Link>
              <Link
                to="/store"
                target="_blank"
                rel="noopener noreferrer"
                className="cp-btn cp-btn--primary"
              >
                <ShoppingBag size={14} aria-hidden="true" /> Store ({cartCount}){' '}
                <ExternalLink size={12} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="cp-btn"
                aria-label="Toggle dark mode"
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={toggleTheme}
              >
                {isDark ? (
                  <Sun size={15} aria-hidden="true" />
                ) : (
                  <Moon size={15} aria-hidden="true" />
                )}
              </button>
              <button type="button" className="cp-btn" onClick={handleLogout}>
                <LogOut size={14} aria-hidden="true" /> Logout
              </button>
            </div>
          </nav>
        </header>

        {!isAccount ? (
          <>
            <section className="cp-hero">
              <div>
                <span className="cp-hero__eyebrow">
                  <ShieldCheck size={13} aria-hidden="true" /> Customer
                  Self-Service
                </span>
                <h1 className="cp-hero__title">
                  Welcome back
                  {customer ? `, ${customer.name || customer.username}` : ''}
                </h1>
                <p className="cp-hero__subtitle">
                  Track your LGChem storefront orders, inspect warranty coverage,
                  or request cylinder refilling and technical support in one
                  place.
                </p>
              </div>
            </section>

            <section className="cp-kpi-grid" aria-label="Customer Summary">
              <div className="cp-kpi-card">
                <small>Total Orders</small>
                <strong>{orders.length}</strong>
              </div>
              <div className="cp-kpi-card">
                <small>Active / Service Orders</small>
                <strong>{activeCount}</strong>
              </div>
              <div className="cp-kpi-card">
                <small>Total Order Value</small>
                <strong>{formatPhp(totalSpent)}</strong>
              </div>
              <div className="cp-kpi-card">
                <small>Items in Store Cart</small>
                <strong>{cartCount} item(s)</strong>
              </div>
            </section>

            <section
              className="cp-card cp-card--active-orders"
              aria-label="Active and Processing Orders"
            >
              <div className="cp-card__header">
                <h2 className="cp-card__title">
                  <Clock size={18} aria-hidden="true" /> Active &amp; Processing
                  Orders
                  <span className="cp-group-count">
                    {activeOrders.length > visibleActiveOrders.length
                      ? `${visibleActiveOrders.length} of ${activeOrders.length}`
                      : activeOrders.length}
                  </span>
                </h2>
                <div className="cp-header-actions">
                  <Link
                    to="/store"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cp-btn"
                  >
                    + New Order in Store{' '}
                    <ExternalLink size={12} aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="cp-table-wrap">
                <table className="cp-table">
                  <thead>
                    <tr>
                      <th>Order Ref #</th>
                      <th>Items</th>
                      <th>Order Date</th>
                      <th>Warranty Until</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>After-Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{
                            textAlign: 'center',
                            padding: 20,
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          No active or processing orders right now. Use Quick
                          Order / Refill or the Storefront to place a new order.
                        </td>
                      </tr>
                    ) : (
                      <>
                        {visibleActiveOrders.map((order) => (
                          <CustomerOrderRow
                            key={order.id}
                            order={order}
                            customer={customer}
                            isExpanded={activeOrder?.id === order.id}
                            copiedRef={copiedRef}
                            onCopyOrderRef={handleCopyOrderRef}
                            onToggleExpand={setActiveOrder}
                            onOrderUpdated={handleOrderUpdated}
                            onNotify={showNotice}
                          />
                        ))}
                        {(remainingActive > 0 || activeExtra > 0) && (
                          <tr className="cp-disclosure-row">
                            <td colSpan={7}>
                              <div className="cp-disclosure-actions">
                                {remainingActive > 0 && (
                                  <button
                                    type="button"
                                    className="cp-disclosure-btn"
                                    onClick={() =>
                                      setActiveExtra(
                                        (prev) => prev + DISCLOSURE_STEP
                                      )
                                    }
                                  >
                                    <ChevronDown
                                      size={14}
                                      aria-hidden="true"
                                    />{' '}
                                    See more active orders
                                  </button>
                                )}
                                {activeExtra > 0 && (
                                  <button
                                    type="button"
                                    className="cp-disclosure-btn"
                                    onClick={() => setActiveExtra(0)}
                                  >
                                    <ChevronUp size={14} aria-hidden="true" />{' '}
                                    See less
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section
              className="cp-card"
              aria-label="Completed and Past Orders"
            >
              <div className="cp-card__header">
                <h2 className="cp-card__title">
                  <Package size={18} aria-hidden="true" /> Completed &amp; Past
                  Orders
                  <span className="cp-group-count">
                    {allPastOrders.length > pastOrders.length
                      ? `${pastOrders.length} of ${allPastOrders.length}`
                      : allPastOrders.length}
                  </span>
                </h2>
                <div className="cp-header-actions">
                  <Link
                    to="/customer/account#history"
                    className="cp-divider-link"
                  >
                    Full History ({orders.length}){' '}
                    <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="cp-toolbar">
                <input
                  type="search"
                  className="cp-input"
                  placeholder="Search past order reference # or product..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="cp-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter past order status"
                >
                  <option value="all">All Past Statuses</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Service Requested">Service Requested</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="cp-table-wrap">
                <table className="cp-table">
                  <thead>
                    <tr>
                      <th>Order Ref #</th>
                      <th>Items</th>
                      <th>Order Date</th>
                      <th>Warranty Until</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>After-Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pastOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{
                            textAlign: 'center',
                            padding: 20,
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          No completed or past orders match your filter.
                        </td>
                      </tr>
                    ) : (
                      <>
                        {pastOrders.map((order) => (
                          <CustomerOrderRow
                            key={order.id}
                            order={order}
                            customer={customer}
                            isExpanded={activeOrder?.id === order.id}
                            copiedRef={copiedRef}
                            onCopyOrderRef={handleCopyOrderRef}
                            onToggleExpand={setActiveOrder}
                            onOrderUpdated={handleOrderUpdated}
                            onNotify={showNotice}
                          />
                        ))}
                        {(remainingPast > 0 || pastExtra > 0) && (
                          <tr className="cp-disclosure-row">
                            <td colSpan={7}>
                              <div className="cp-disclosure-actions">
                                {remainingPast > 0 && (
                                  <button
                                    type="button"
                                    className="cp-disclosure-btn"
                                    onClick={() =>
                                      setPastExtra(
                                        (prev) => prev + DISCLOSURE_STEP
                                      )
                                    }
                                  >
                                    <ChevronDown
                                      size={14}
                                      aria-hidden="true"
                                    />{' '}
                                    See more past orders
                                  </button>
                                )}
                                {pastExtra > 0 && (
                                  <button
                                    type="button"
                                    className="cp-disclosure-btn"
                                    onClick={() => setPastExtra(0)}
                                  >
                                    <ChevronUp size={14} aria-hidden="true" />{' '}
                                    See less
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <CustomerQuotationsSection
              customer={customer}
              onNotify={showNotice}
            />

            <section className="cp-card">
              <div className="cp-support-bar">
                <span>
                  <Phone
                    size={14}
                    aria-hidden="true"
                    style={{ verticalAlign: 'middle', marginRight: 6 }}
                  />
                  <strong>LGChem Support Hotline:</strong> (02) 8809-4889 · 0917
                  133 3207 · sales@lgchem.com.ph
                </span>
                <span>Alabang Corporate Center, Muntinlupa City</span>
              </div>
            </section>
          </>
        ) : (
          <CustomerAccountSection
            customer={customer}
            onUpdateCustomer={setCustomer}
            orders={orders}
            copiedRef={copiedRef}
            onCopyOrderRef={handleCopyOrderRef}
            activeOrder={activeOrder}
            onToggleExpand={setActiveOrder}
            onOrderUpdated={handleOrderUpdated}
            onNotify={showNotice}
          />
        )}
      </div>

      {notices.length > 0 && (
        <div
          className="cp-notice-stack"
          role="region"
          aria-label="Notifications"
          aria-live="polite"
        >
          {notices.map((item) => (
            <div key={item.id} className="cp-notice" role="status">
              <span>{item.message}</span>
              <button
                type="button"
                className="cp-btn cp-notice__close"
                onClick={() => dismissNotice(item.id)}
                aria-label="Dismiss notice"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <CustomerQuickOrderModal
        customer={customer}
        onOrderCreated={(entry) => {
          setOrders((prev) => [entry, ...prev]);
          refreshSyncedOrders(customer);
        }}
        onNotify={showNotice}
      />
    </div>
  );
}
