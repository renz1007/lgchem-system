import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  FileText,
  Package,
  Pencil,
  Save,
  User,
  X,
} from 'lucide-react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import {
  exportOrdersCsv,
  exportOrdersPdf,
} from '@/pages/customer/customer-exports';
import { CustomerOrderRow } from '@/pages/customer/customer-order-row';

function isRefillTransaction(order) {
  const ref = String(order?.referenceNo || '').toUpperCase();
  if (ref.startsWith('RFL-')) return true;
  if (String(order?.warrantyLabel || '').toLowerCase().includes('refill')) {
    return true;
  }
  return (order?.items || []).some((item) =>
    String(item?.name || '').toLowerCase().includes('refill')
  );
}

export function CustomerAccountSection({
  customer,
  onUpdateCustomer,
  orders,
  copiedRef,
  onCopyOrderRef,
  activeOrder,
  onToggleExpand,
  onOrderUpdated,
  onNotify,
}) {
  const [profileName, setProfileName] = useState(
    () => customer?.name || customer?.username || ''
  );
  const [profileEmail, setProfileEmail] = useState(() => {
    const raw = String(customer?.email || '').trim();
    if (!raw || raw === 'customer') return 'customer@lgchem.com.ph';
    return raw;
  });
  const [profilePhone, setProfilePhone] = useState(() => customer?.phone || '');
  const [profileAddress, setProfileAddress] = useState(
    () => customer?.address || ''
  );
  const [profileAccountType, setProfileAccountType] = useState(
    () => customer?.accountType || 'Individual'
  );
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState('all');
  const [historyType, setHistoryType] = useState('all');
  const [historySort, setHistorySort] = useState('newest');

  useEffect(() => {
    if (window.location.hash === '#history') {
      const target = document.getElementById('history');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  const filteredHistoryOrders = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const list = (orders || []).filter((order) => {
      const itemsText = (order.items || [])
        .map((i) => i.name)
        .join(' ')
        .toLowerCase();
      const matchesSearch =
        !q ||
        String(order.referenceNo || '').toLowerCase().includes(q) ||
        itemsText.includes(q);
      const matchesStatus =
        historyStatus === 'all' || order.status === historyStatus;
      const isRefill = isRefillTransaction(order);
      const matchesType =
        historyType === 'all' ||
        (historyType === 'refill' && isRefill) ||
        (historyType === 'brand-new' && !isRefill);
      return matchesSearch && matchesStatus && matchesType;
    });

    return [...list].sort((a, b) => {
      if (historySort === 'oldest') {
        return String(a.orderDate || '').localeCompare(
          String(b.orderDate || '')
        );
      }
      if (historySort === 'total-desc') {
        return Number(b.total || 0) - Number(a.total || 0);
      }
      if (historySort === 'warranty') {
        return String(a.warrantyUntil || '9999').localeCompare(
          String(b.warrantyUntil || '9999')
        );
      }
      return String(b.orderDate || '').localeCompare(String(a.orderDate || ''));
    });
  }, [orders, historySearch, historyStatus, historyType, historySort]);

  const hasActiveHistoryFilter =
    Boolean(historySearch.trim()) ||
    historyStatus !== 'all' ||
    historyType !== 'all';

  function handleStartEdit(e) {
    e.preventDefault();
    setProfileName(customer?.name || customer?.username || '');
    const rawEmail = String(customer?.email || '').trim();
    setProfileEmail(
      !rawEmail || rawEmail === 'customer' ? 'customer@lgchem.com.ph' : rawEmail
    );
    setProfilePhone(customer?.phone || '');
    setProfileAddress(customer?.address || '');
    setProfileAccountType(customer?.accountType || 'Individual');
    setProfileSaved(false);
    setIsEditingAccount(true);
  }

  function handleCancelEdit() {
    setProfileName(customer?.name || customer?.username || '');
    const rawEmail = String(customer?.email || '').trim();
    setProfileEmail(
      !rawEmail || rawEmail === 'customer' ? 'customer@lgchem.com.ph' : rawEmail
    );
    setProfilePhone(customer?.phone || '');
    setProfileAddress(customer?.address || '');
    setProfileAccountType(customer?.accountType || 'Individual');
    setIsEditingAccount(false);
  }

  function handleSaveAccountProfile(e) {
    e.preventDefault();
    if (!isEditingAccount) return;
    const updatedCustomer = {
      ...(customer || {}),
      name: profileName.trim() || customer?.username || 'LGChem Customer',
      email: profileEmail.trim(),
      phone: profilePhone.trim(),
      address: profileAddress.trim(),
      accountType: profileAccountType,
    };
    onUpdateCustomer(updatedCustomer);
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOMER_SESSION,
        JSON.stringify(updatedCustomer)
      );
    } catch {
      // Ignore storage errors
    }
    setIsEditingAccount(false);
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2200);
  }

  return (
    <>
      <section className="cp-card" aria-label="Customer Account Management">
        <div className="cp-card__header">
          <h1 className="cp-card__title">
            <User size={19} aria-hidden="true" /> Account Management
            <span className="cp-status-pill" data-tone="success">
              Active Customer
            </span>
          </h1>
          <div className="cp-header-actions">
            {profileSaved && !isEditingAccount && (
              <span className="cp-status-pill" data-tone="success">
                <Check size={13} aria-hidden="true" /> Changes Saved
              </span>
            )}
            {!isEditingAccount && (
              <button
                key="edit-account"
                type="button"
                className="cp-btn cp-btn--primary"
                onClick={handleStartEdit}
              >
                <Pencil size={13} aria-hidden="true" /> Edit Account Details
              </button>
            )}
          </div>
        </div>

        {!isEditingAccount ? (
          <dl className="cp-account-summary">
            <div className="cp-account-summary__item">
              <dt>Account Name</dt>
              <dd>{profileName || customer?.username || 'LGChem Customer'}</dd>
            </div>
            <div className="cp-account-summary__item">
              <dt>Username</dt>
              <dd>@{customer?.username || 'customer'}</dd>
            </div>
            <div className="cp-account-summary__item">
              <dt>Email</dt>
              <dd>{profileEmail || 'customer@lgchem.com.ph'}</dd>
            </div>
            <div className="cp-account-summary__item">
              <dt>Contact</dt>
              <dd>{profilePhone || 'Not set'}</dd>
            </div>
            <div className="cp-account-summary__item cp-account-summary__item--wide">
              <dt>Service &amp; Delivery Address</dt>
              <dd>{profileAddress || 'Not set'}</dd>
            </div>
            <div className="cp-account-summary__item cp-account-summary__item--wide">
              <dt>Account Type</dt>
              <dd>{profileAccountType || 'Individual'}</dd>
            </div>
          </dl>
        ) : (
          <form className="cp-account-form" onSubmit={handleSaveAccountProfile}>
            <div className="cp-account-grid">
              <label className="cp-service-field">
                <span>Account Name</span>
                <input
                  type="text"
                  className="cp-input"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="e.g. LGChem Demo Customer"
                  required
                />
              </label>
              <label className="cp-service-field">
                <span>Username</span>
                <input
                  type="text"
                  className="cp-input"
                  value={customer?.username || 'customer'}
                  disabled
                />
              </label>
              <label className="cp-service-field">
                <span>Email Address</span>
                <input
                  type="email"
                  className="cp-input"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  placeholder="customer@lgchem.com.ph"
                />
              </label>
              <label className="cp-service-field">
                <span>Contact Number</span>
                <input
                  type="tel"
                  className="cp-input"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="0917 000 0000"
                />
              </label>
              <label className="cp-service-field">
                <span>Account Type</span>
                <select
                  className="cp-select"
                  value={profileAccountType}
                  onChange={(e) => setProfileAccountType(e.target.value)}
                >
                  <option value="Individual">Individual</option>
                  <option value="Corporate / B2B">Corporate / B2B</option>
                </select>
              </label>
              <label
                className="cp-service-field"
                style={{ gridColumn: '1 / -1' }}
              >
                <span>Service &amp; Delivery Address</span>
                <input
                  type="text"
                  className="cp-input"
                  value={profileAddress}
                  onChange={(e) => setProfileAddress(e.target.value)}
                  placeholder="Building, street, barangay, city..."
                />
              </label>
            </div>
            <div className="cp-account-actions">
              <button
                key="save-account"
                type="submit"
                className="cp-btn cp-btn--primary"
              >
                <Save size={14} aria-hidden="true" /> Save Changes
              </button>
              <button
                key="cancel-account"
                type="button"
                className="cp-btn"
                onClick={handleCancelEdit}
              >
                <X size={14} aria-hidden="true" /> Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <section
        id="history"
        className="cp-card"
        aria-label="Transaction History"
      >
        <div className="cp-card__header">
          <h2 className="cp-card__title">
            <Package size={18} aria-hidden="true" /> Transaction &amp; Service
            History
            <span className="cp-group-count">
              {hasActiveHistoryFilter
                ? `${filteredHistoryOrders.length} of ${orders.length}`
                : orders.length}
            </span>
          </h2>
          <div className="cp-header-actions">
            <button
              type="button"
              className="cp-btn"
              onClick={() => {
                exportOrdersCsv(filteredHistoryOrders);
                onNotify(
                  `Exported ${filteredHistoryOrders.length} transaction(s) to CSV.`
                );
              }}
              disabled={filteredHistoryOrders.length === 0}
            >
              <Download size={13} aria-hidden="true" /> Export CSV
            </button>
            <button
              type="button"
              className="cp-btn"
              onClick={() => {
                exportOrdersPdf(filteredHistoryOrders, customer);
                onNotify(
                  `Saved PDF statement for ${filteredHistoryOrders.length} transaction(s).`
                );
              }}
              disabled={filteredHistoryOrders.length === 0}
            >
              <FileText size={13} aria-hidden="true" /> Save PDF
            </button>
          </div>
        </div>

        <div className="cp-toolbar cp-toolbar--history">
          <input
            type="search"
            className="cp-input"
            placeholder="Search reference # or item..."
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            aria-label="Search transaction history"
          />
          <select
            className="cp-select"
            value={historyType}
            onChange={(e) => setHistoryType(e.target.value)}
            aria-label="Filter transaction type"
          >
            <option value="all">All Transaction Types</option>
            <option value="brand-new">Brand-New Orders</option>
            <option value="refill">Refilling &amp; Recharging</option>
          </select>
          <select
            className="cp-select"
            value={historyStatus}
            onChange={(e) => setHistoryStatus(e.target.value)}
            aria-label="Filter order status"
          >
            <option value="all">All Order Statuses</option>
            <option value="Order Placed">Order Placed</option>
            <option value="Processing">Processing</option>
            <option value="Delivered">Delivered</option>
            <option value="Service Requested">Service Requested</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select
            className="cp-select"
            value={historySort}
            onChange={(e) => setHistorySort(e.target.value)}
            aria-label="Sort transaction history"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="total-desc">Sort: Highest Total</option>
            <option value="warranty">Sort: Warranty Expiring Soon</option>
          </select>
          {hasActiveHistoryFilter && (
            <button
              type="button"
              className="cp-btn"
              onClick={() => {
                setHistorySearch('');
                setHistoryStatus('all');
                setHistoryType('all');
              }}
            >
              <X size={13} aria-hidden="true" /> Clear
            </button>
          )}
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
                <th>After-Sales / Receipt</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistoryOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      padding: 20,
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    {orders.length === 0
                      ? 'No transactions recorded yet.'
                      : 'No transactions match your current search or filters.'}
                  </td>
                </tr>
              ) : (
                filteredHistoryOrders.map((order) => (
                  <CustomerOrderRow
                    key={order.id}
                    order={order}
                    customer={customer}
                    isExpanded={activeOrder?.id === order.id}
                    copiedRef={copiedRef}
                    onCopyOrderRef={onCopyOrderRef}
                    onToggleExpand={onToggleExpand}
                    onOrderUpdated={onOrderUpdated}
                    onNotify={onNotify}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
