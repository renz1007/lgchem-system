import { Fragment, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Copy,
  Gift,
  LogOut,
  Moon,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  Wrench,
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
  listCustomerOrders,
  requestOrderService,
} from '@/services/customer-orders-service';
import {
  REFILLING_PRICELIST,
  detectExtinguisherFromName,
  getRefillingRate,
} from '@/config/refilling-pricelist';
import '@/styles/pages/customer.css';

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

function formatPhp(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

function getOrderTone(status) {
  if (status === 'Delivered') return 'success';
  if (status === 'Processing' || status === 'Service Requested') {
    return 'warning';
  }
  return 'info';
}

const SERVICE_REASON_PRESETS = {
  'Installation & Setup': [
    'Wall Mounting',
    'FDAS / Alarm Setup',
    'Suppression Commissioning',
    'Signage & Exit Light Setup',
  ],
  'Onboarding & Training': [
    'PASS Extinguisher Demo',
    'Staff Safety Briefing',
    'FDAS Panel Walkthrough',
    'Annual Safety Refresher',
  ],
  'Refilling & Recharging': [
    'Annual Refill',
    'Discharged / Used',
    'Low Pressure Gauge',
    'Hydrostatic Test',
  ],
  'Warranty Claim': [
    'Pressure Drop (Sealed)',
    'Faulty Gauge / Valve',
    'Cylinder Leak',
    'Missing / Defective Part',
  ],
  'Return / Exchange': [
    'Wrong Size / Capacity',
    'Damaged in Transit',
    'Wrong Item Delivered',
    'Defective on Arrival',
  ],
};

const SERVICE_MODE_OPTIONS = [
  'Pickup & Delivery',
  'On-Site Technician Visit',
  'Alabang Office Drop-off',
  'Bacoor Plant Drop-off',
];

const TIME_SLOTS = [
  'Morning (8:00 AM – 12:00 PM)',
  'Afternoon (1:00 PM – 5:00 PM)',
];

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function getDefaultServiceMode(type) {
  if (type === 'Installation & Setup' || type === 'Onboarding & Training') {
    return 'On-Site Technician Visit';
  }
  return 'Pickup & Delivery';
}

export function CustomerPage({ section = 'home' }) {
  const isReferrals = section === 'referrals';
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [customer] = useState(readCustomer);
  const [cartCount] = useState(readCartCount);
  const [orders, setOrders] = useState(() => listCustomerOrders(readCustomer()));
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [copied, setCopied] = useState(false);

  const minScheduleDate = useMemo(() => getTomorrowIso(), []);
  const [activeOrder, setActiveOrder] = useState(null);
  const [serviceType, setServiceType] = useState('Refilling & Recharging');
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [refillTypeId, setRefillTypeId] = useState(REFILLING_PRICELIST[0].id);
  const [refillSizeLbs, setRefillSizeLbs] = useState(
    REFILLING_PRICELIST[0].sizes[3].lbs
  );
  const [serviceQty, setServiceQty] = useState(1);
  const [serviceReason, setServiceReason] = useState(
    SERVICE_REASON_PRESETS['Refilling & Recharging'][0]
  );
  const [serviceMode, setServiceMode] = useState('Pickup & Delivery');
  const [preferredDate, setPreferredDate] = useState(minScheduleDate);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [showOptionalNote, setShowOptionalNote] = useState(false);
  const [serviceNotes, setServiceNotes] = useState('');
  const [submittingService, setSubmittingService] = useState(false);
  const [notice, setNotice] = useState('');

  const activeRefillInfo = useMemo(
    () => getRefillingRate(refillTypeId, refillSizeLbs),
    [refillTypeId, refillSizeLbs]
  );
  const estimatedRefillTotal = activeRefillInfo.unitPrice * serviceQty;

  function openServiceForm(order) {
    const initialType = 'Refilling & Recharging';
    const firstItem = order.items?.[0];
    const detected = detectExtinguisherFromName(firstItem?.name || '');
    setActiveOrder(order);
    setServiceType(initialType);
    setSelectedItemIndex(0);
    setRefillTypeId(detected.typeId);
    setRefillSizeLbs(detected.sizeLbs);
    setServiceQty(Math.max(1, Number(firstItem?.qty || 1)));
    setServiceReason(SERVICE_REASON_PRESETS[initialType][0]);
    setServiceMode(getDefaultServiceMode(initialType));
    setPreferredDate(minScheduleDate);
    setTimeSlot(TIME_SLOTS[0]);
    setShowOptionalNote(false);
    setServiceNotes('');
  }

  function handleRefillTypeChange(nextTypeId) {
    setRefillTypeId(nextTypeId);
    const nextObj =
      REFILLING_PRICELIST.find((t) => t.id === nextTypeId) ||
      REFILLING_PRICELIST[0];
    const keepCurrent = nextObj.sizes.some((s) => s.lbs === refillSizeLbs);
    if (!keepCurrent) {
      setRefillSizeLbs(nextObj.sizes[0].lbs);
    }
  }

  function handleServiceTypeChange(nextType) {
    setServiceType(nextType);
    const presets = SERVICE_REASON_PRESETS[nextType] || [];
    setServiceReason(presets[0] || '');
    setServiceMode(getDefaultServiceMode(nextType));
  }

  function buildStructuredServiceSummary(order) {
    const items = order?.items || [];
    const chosenItem = items[selectedItemIndex] || items[0];
    const parts = [];
    if (serviceType === 'Refilling & Recharging') {
      parts.push(
        `Refill: ${serviceQty}× ${activeRefillInfo.type.shortLabel} (${activeRefillInfo.size.lbs}) — ${formatPhp(estimatedRefillTotal)}`
      );
    } else if (chosenItem) {
      parts.push(`Item: ${serviceQty}× ${chosenItem.name}`);
    }
    if (serviceReason) {
      parts.push(`Reason: ${serviceReason}`);
    }
    if (serviceMode) {
      parts.push(`Mode: ${serviceMode}`);
    }
    if (preferredDate) {
      parts.push(`Schedule: ${preferredDate} (${timeSlot})`);
    }
    if (serviceNotes.trim()) {
      parts.push(`Note: ${serviceNotes.trim()}`);
    }
    return parts.join(' | ');
  }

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
    navigate('/login', { replace: true });
  }

  const referralCode = customer?.username
    ? `LGCHEM-${customer.username.toUpperCase().slice(0, 8)}`
    : 'LGCHEM-PARTNER2026';

  function handleCopyCode() {
    navigator.clipboard?.writeText(referralCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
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
    });
  }, [orders, search, statusFilter]);

  const totalSpent = useMemo(
    () => orders.reduce((sum, o) => sum + Number(o.total || 0), 0),
    [orders]
  );
  const activeCount = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered').length,
    [orders]
  );

  async function handleSubmitService(e) {
    e.preventDefault();
    if (!activeOrder) return;
    setSubmittingService(true);
    try {
      const structuredNotes = buildStructuredServiceSummary(activeOrder);
      const updated = await requestOrderService({
        order: activeOrder,
        serviceType,
        notes: structuredNotes,
        estimatedAmount:
          serviceType === 'Refilling & Recharging'
            ? estimatedRefillTotal
            : undefined,
      });
      if (updated) {
        setOrders((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
      setNotice(
        `Service ticket AS-${activeOrder.referenceNo} submitted to After-Sales (${serviceType} — ${serviceReason}).`
      );
      setActiveOrder(null);
      setServiceNotes('');
      setShowOptionalNote(false);
    } finally {
      setSubmittingService(false);
    }
  }

  return (
    <div className="customer-portal">
      <div className="customer-portal__shell">
        <header className="customer-portal__header">
          <div className="customer-portal__brand">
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
          </div>

          <nav className="customer-portal__nav">
            <Link
              to="/customer"
              className={`cp-btn${!isReferrals ? ' cp-btn--active' : ''}`}
            >
              <Package size={14} aria-hidden="true" /> Overview
            </Link>
            <Link
              to="/customer/referrals"
              className={`cp-btn${isReferrals ? ' cp-btn--active' : ''}`}
            >
              <Gift size={14} aria-hidden="true" /> Referrals
            </Link>
            <Link to="/" className="cp-btn">
              Company Site
            </Link>
            <Link
              to="/store"
              target="_blank"
              rel="noopener noreferrer"
              className="cp-btn cp-btn--primary"
            >
              <Store size={14} aria-hidden="true" /> Store ({cartCount})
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
          </nav>
        </header>

        {!isReferrals ? (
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
              <div className="cp-hero__actions">
                <Link
                  to="/store"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cp-hero__cta"
                >
                  <ShoppingBag size={15} aria-hidden="true" /> Browse Equipment
                </Link>
                <Link
                  to="/customer/referrals"
                  className="cp-hero__cta cp-hero__cta--ghost"
                >
                  <Gift size={15} aria-hidden="true" /> Partner Referrals
                </Link>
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

            <section className="cp-card" aria-label="My Storefront Orders">
              <div className="cp-card__header">
                <h2 className="cp-card__title">
                  <Package size={18} aria-hidden="true" /> My Orders &amp;
                  Warranty Tracker
                </h2>
                <Link
                  to="/store"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cp-btn"
                >
                  + New Order in Store
                </Link>
              </div>

              {notice && (
                <div className="cp-notice" role="status" aria-live="polite">
                  <span>{notice}</span>
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={() => setNotice('')}
                    aria-label="Dismiss notice"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="cp-toolbar">
                <input
                  type="search"
                  className="cp-input"
                  placeholder="Search order reference # or product..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="cp-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Order Statuses</option>
                  <option value="Order Placed">Order Placed</option>
                  <option value="Processing">Processing</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Service Requested">Service Requested</option>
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
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{
                            textAlign: 'center',
                            padding: 20,
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          No orders found. Place an order in the Storefront to
                          track it here.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => {
                        const isExpanded = activeOrder?.id === order.id;
                        return (
                          <Fragment key={order.id}>
                            <tr>
                              <td>
                                <strong>{order.referenceNo}</strong>
                              </td>
                              <td>
                                {(order.items || []).map((item, idx) => (
                                  <div key={`${order.id}-${idx}`}>
                                    {item.qty}× {item.name}
                                  </div>
                                ))}
                                {order.serviceRequest && (
                                  <div
                                    style={{
                                      fontSize: 11,
                                      color: 'var(--color-text-muted)',
                                      marginTop: 3,
                                    }}
                                  >
                                    Ticket AS-{order.referenceNo}:{' '}
                                    {order.serviceRequest.type}
                                  </div>
                                )}
                              </td>
                              <td>{order.orderDate}</td>
                              <td>
                                <div>{order.warrantyUntil || '—'}</div>
                                {order.warrantyLabel && (
                                  <div
                                    style={{
                                      fontSize: 11,
                                      color: 'var(--color-text-muted)',
                                    }}
                                  >
                                    {order.warrantyLabel}
                                  </div>
                                )}
                              </td>
                              <td>
                                <strong>{formatPhp(order.total)}</strong>
                              </td>
                              <td>
                                <span
                                  className="cp-status-pill"
                                  data-tone={getOrderTone(order.status)}
                                >
                                  {order.status}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className={`cp-btn${isExpanded ? ' cp-btn--active' : ''}`}
                                  aria-expanded={isExpanded}
                                  onClick={() => {
                                    if (isExpanded) {
                                      setActiveOrder(null);
                                      return;
                                    }
                                    openServiceForm(order);
                                  }}
                                >
                                  <Wrench size={13} aria-hidden="true" />{' '}
                                  {order.serviceRequest
                                    ? 'New Ticket'
                                    : 'Request Service'}
                                </button>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="cp-service-row">
                                <td colSpan={7}>
                                  <form
                                    className="cp-service-panel"
                                    onSubmit={handleSubmitService}
                                  >
                                    <div className="cp-service-head">
                                      <h4>
                                        Request After-Sales Service for{' '}
                                        <strong>{order.referenceNo}</strong>
                                      </h4>
                                      <span className="cp-service-hint">
                                        Select options below — no typing required
                                      </span>
                                    </div>

                                    <div className="cp-service-grid">
                                      <label className="cp-service-field cp-service-field--primary">
                                        <span>Service Type</span>
                                        <select
                                          className="cp-select"
                                          value={serviceType}
                                          onChange={(e) =>
                                            handleServiceTypeChange(
                                              e.target.value
                                            )
                                          }
                                        >
                                          <option value="Installation & Setup">
                                            Installation &amp; Setup
                                          </option>
                                          <option value="Onboarding & Training">
                                            Onboarding &amp; Training
                                          </option>
                                          <option value="Refilling & Recharging">
                                            Refilling &amp; Recharging
                                          </option>
                                          <option value="Warranty Claim">
                                            Warranty Claim
                                          </option>
                                          <option value="Return / Exchange">
                                            Return / Exchange
                                          </option>
                                        </select>
                                      </label>

                                      {serviceType ===
                                      'Refilling & Recharging' ? (
                                        <>
                                          <label className="cp-service-field">
                                            <span>Extinguisher Type (7)</span>
                                            <select
                                              className="cp-select"
                                              value={refillTypeId}
                                              onChange={(e) =>
                                                handleRefillTypeChange(
                                                  e.target.value
                                                )
                                              }
                                            >
                                              {REFILLING_PRICELIST.map(
                                                (ext) => (
                                                  <option
                                                    key={ext.id}
                                                    value={ext.id}
                                                  >
                                                    {ext.label}
                                                  </option>
                                                )
                                              )}
                                            </select>
                                          </label>

                                          <label className="cp-service-field">
                                            <span>Capacity &amp; 2026 Rate</span>
                                            <select
                                              className="cp-select"
                                              value={refillSizeLbs}
                                              onChange={(e) =>
                                                setRefillSizeLbs(e.target.value)
                                              }
                                            >
                                              {activeRefillInfo.type.sizes.map(
                                                (sz) => (
                                                  <option
                                                    key={sz.lbs}
                                                    value={sz.lbs}
                                                  >
                                                    {sz.lbs} —{' '}
                                                    {formatPhp(sz.price)}
                                                  </option>
                                                )
                                              )}
                                            </select>
                                          </label>
                                        </>
                                      ) : (
                                        <label className="cp-service-field">
                                          <span>Order Item</span>
                                          <select
                                            className="cp-select"
                                            value={selectedItemIndex}
                                            onChange={(e) => {
                                              const idx = Number(
                                                e.target.value
                                              );
                                              setSelectedItemIndex(idx);
                                              const maxQty = Math.max(
                                                1,
                                                Number(
                                                  order.items?.[idx]?.qty || 1
                                                )
                                              );
                                              setServiceQty(maxQty);
                                            }}
                                          >
                                            {(order.items || []).map(
                                              (item, idx) => (
                                                <option
                                                  key={`${order.id}-opt-${idx}`}
                                                  value={idx}
                                                >
                                                  {item.name} (Ordered:{' '}
                                                  {item.qty})
                                                </option>
                                              )
                                            )}
                                          </select>
                                        </label>
                                      )}

                                      <div className="cp-service-field">
                                        <span>Unit Count</span>
                                        <div className="cp-qty-stepper">
                                          <button
                                            type="button"
                                            className="cp-qty-btn"
                                            aria-label="Decrease unit count"
                                            disabled={serviceQty <= 1}
                                            onClick={() =>
                                              setServiceQty((q) =>
                                                Math.max(1, q - 1)
                                              )
                                            }
                                          >
                                            −
                                          </button>
                                          <strong>{serviceQty}</strong>
                                          <button
                                            type="button"
                                            className="cp-qty-btn"
                                            aria-label="Increase unit count"
                                            disabled={
                                              serviceType !==
                                                'Refilling & Recharging' &&
                                              serviceQty >=
                                                Math.max(
                                                  1,
                                                  Number(
                                                    order.items?.[
                                                      selectedItemIndex
                                                    ]?.qty || 1
                                                  )
                                                )
                                            }
                                            onClick={() =>
                                              setServiceQty((q) =>
                                                serviceType ===
                                                'Refilling & Recharging'
                                                  ? Math.min(200, q + 1)
                                                  : Math.min(
                                                      Math.max(
                                                        1,
                                                        Number(
                                                          order.items?.[
                                                            selectedItemIndex
                                                          ]?.qty || 1
                                                        )
                                                      ),
                                                      q + 1
                                                    )
                                              )
                                            }
                                          >
                                            +
                                          </button>
                                        </div>
                                      </div>

                                      <label className="cp-service-field">
                                        <span>Service Mode</span>
                                        <select
                                          className="cp-select"
                                          value={serviceMode}
                                          onChange={(e) =>
                                            setServiceMode(e.target.value)
                                          }
                                        >
                                          {SERVICE_MODE_OPTIONS.map((mode) => (
                                            <option key={mode} value={mode}>
                                              {mode}
                                            </option>
                                          ))}
                                        </select>
                                      </label>

                                      <label className="cp-service-field">
                                        <span>Preferred Date</span>
                                        <input
                                          type="date"
                                          className="cp-input"
                                          min={minScheduleDate}
                                          value={preferredDate}
                                          onChange={(e) =>
                                            setPreferredDate(e.target.value)
                                          }
                                          required
                                        />
                                      </label>

                                      <label className="cp-service-field">
                                        <span>Preferred Time</span>
                                        <select
                                          className="cp-select"
                                          value={timeSlot}
                                          onChange={(e) =>
                                            setTimeSlot(e.target.value)
                                          }
                                        >
                                          {TIME_SLOTS.map((slot) => (
                                            <option key={slot} value={slot}>
                                              {slot}
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                    </div>

                                    <div className="cp-reason-block">
                                      <span className="cp-reason-label">
                                        Select Reason / Scope
                                      </span>
                                      <div className="cp-chip-group">
                                        {(
                                          SERVICE_REASON_PRESETS[serviceType] ||
                                          []
                                        ).map((preset) => (
                                          <button
                                            key={preset}
                                            type="button"
                                            className={`cp-chip${
                                              serviceReason === preset
                                                ? ' cp-chip--active'
                                                : ''
                                            }`}
                                            onClick={() =>
                                              setServiceReason(preset)
                                            }
                                          >
                                            {preset}
                                          </button>
                                        ))}
                                      </div>
                                    </div>

                                    {showOptionalNote ? (
                                      <div className="cp-optional-note">
                                        <input
                                          type="text"
                                          className="cp-input"
                                          placeholder="Optional landmark, gate pass, or contact person..."
                                          value={serviceNotes}
                                          onChange={(e) =>
                                            setServiceNotes(e.target.value)
                                          }
                                        />
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        className="cp-note-toggle"
                                        onClick={() =>
                                          setShowOptionalNote(true)
                                        }
                                      >
                                        + Add optional landmark or note
                                      </button>
                                    )}

                                    <div className="cp-service-footer">
                                      <div className="cp-service-preview">
                                        {serviceType ===
                                          'Refilling & Recharging' && (
                                          <div className="cp-refill-estimate">
                                            <strong>
                                              Estimated Refill Total:{' '}
                                              {formatPhp(estimatedRefillTotal)}
                                            </strong>{' '}
                                            <span>
                                              ({serviceQty}×{' '}
                                              {formatPhp(
                                                activeRefillInfo.unitPrice
                                              )}{' '}
                                              •{' '}
                                              {
                                                activeRefillInfo.type
                                                  .refilledWarrantyYears
                                              }
                                              y Refilled Warranty)
                                            </span>
                                          </div>
                                        )}
                                        <strong>Summary:</strong>{' '}
                                        {buildStructuredServiceSummary(order)}
                                      </div>
                                      <div className="cp-service-actions">
                                        <button
                                          type="submit"
                                          className="cp-btn cp-btn--primary"
                                          disabled={submittingService}
                                        >
                                          {submittingService
                                            ? 'Submitting...'
                                            : 'Submit Ticket'}
                                        </button>
                                        <button
                                          type="button"
                                          className="cp-btn"
                                          onClick={() => setActiveOrder(null)}
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  </form>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="cp-card">
              <div className="cp-support-bar">
                <span>
                  <Phone
                    size={14}
                    aria-hidden="true"
                    style={{ verticalAlign: 'middle', marginRight: 6 }}
                  />
                  <strong>LGChem Support Hotline:</strong> 0917 133 3207 ·
                  lgchemt@gmail.com
                </span>
                <span>West Service Road, Alabang, Muntinlupa City</span>
              </div>
            </section>
          </>
        ) : (
          <section className="cp-card">
            <div className="cp-card__header">
              <h1 className="cp-card__title">
                <Gift size={20} aria-hidden="true" /> Partner Referral Program
              </h1>
              <span className="cp-status-pill" data-tone="success">
                Active Program
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: 'var(--color-text-muted)',
                lineHeight: 1.6,
              }}
            >
              Share your unique LGChem referral code with businesses looking for
              certified fire extinguishers, FM-200 suppression systems, or PPE.
            </p>

            <div className="cp-referral-box">
              <div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: 'var(--color-text-muted)',
                  }}
                >
                  Your Referral Code
                </div>
                <div className="cp-referral-code">{referralCode}</div>
              </div>
              <button
                type="button"
                className="cp-btn cp-btn--primary"
                onClick={handleCopyCode}
              >
                {copied ? (
                  <>
                    <Check size={14} aria-hidden="true" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy size={14} aria-hidden="true" /> Copy Referral Code
                  </>
                )}
              </button>
            </div>

            <div className="cp-steps-grid">
              <div className="cp-step-card">
                <strong>1. Share Your Code</strong>
                <p>
                  Send your referral code to partner offices, warehouses, or
                  contractors needing BFP-compliant safety gear.
                </p>
              </div>
              <div className="cp-step-card">
                <strong>2. Partner Places an Order</strong>
                <p>
                  Your referred business quotes your code during storefront or
                  corporate sales checkout.
                </p>
              </div>
              <div className="cp-step-card">
                <strong>3. Earn Service Credits</strong>
                <p>
                  Receive priority refilling discounts and loyalty perks on your
                  next LGChem equipment order.
                </p>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
