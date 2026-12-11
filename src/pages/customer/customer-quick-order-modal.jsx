import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShoppingBag, X } from 'lucide-react';
import {
  REFILLING_PRICELIST,
  getBrandNewRate,
  getRefillingRate,
} from '@/config/refilling-pricelist';
import {
  createCustomerOrder,
  createStandaloneRefillTicket,
} from '@/services/customer-orders-service';
import {
  SERVICE_MODE_OPTIONS,
  SERVICE_REASON_PRESETS,
  TIME_SLOTS,
  formatPhp,
  getTomorrowIso,
} from '@/pages/customer/customer-exports';

export function CustomerQuickOrderModal({ customer, onOrderCreated, onNotify }) {
  const minScheduleDate = useMemo(() => getTomorrowIso(), []);
  const [quickBuyOpen, setQuickBuyOpen] = useState(false);
  const [quickMode, setQuickMode] = useState('brand-new');
  const [qpTypeId, setQpTypeId] = useState(REFILLING_PRICELIST[0].id);
  const [qpSizeLbs, setQpSizeLbs] = useState(REFILLING_PRICELIST[0].sizes[3].lbs);
  const [qpQty, setQpQty] = useState(1);
  const [qpDeliveryMode, setQpDeliveryMode] = useState('Delivery');
  const [qpRefillMode, setQpRefillMode] = useState('Pickup & Delivery');
  const [qpRefillReason, setQpRefillReason] = useState(
    SERVICE_REASON_PRESETS['Refilling & Recharging'][0]
  );
  const [qpRefillDate, setQpRefillDate] = useState(minScheduleDate);
  const [qpRefillSlot, setQpRefillSlot] = useState(TIME_SLOTS[0]);
  const [submittingQuick, setSubmittingQuick] = useState(false);

  useEffect(() => {
    if (!quickBuyOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setQuickBuyOpen(false);
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [quickBuyOpen]);

  const qpInfo = useMemo(
    () =>
      quickMode === 'refill'
        ? getRefillingRate(qpTypeId, qpSizeLbs)
        : getBrandNewRate(qpTypeId, qpSizeLbs),
    [quickMode, qpTypeId, qpSizeLbs]
  );
  const qpTotal = qpInfo.unitPrice * qpQty;

  function handleQpTypeChange(nextTypeId) {
    setQpTypeId(nextTypeId);
    const nextObj =
      REFILLING_PRICELIST.find((t) => t.id === nextTypeId) ||
      REFILLING_PRICELIST[0];
    if (!nextObj.sizes.some((s) => s.lbs === qpSizeLbs)) {
      setQpSizeLbs(nextObj.sizes[0].lbs);
    }
  }

  async function handleQuickPurchaseSubmit(e) {
    e.preventDefault();
    const itemName = `${qpInfo.size.lbs} ${qpInfo.type.label}`;
    if (quickMode === 'refill') {
      setSubmittingQuick(true);
      try {
        const notes = `Refill: ${qpQty}× ${qpInfo.type.shortLabel} (${qpInfo.size.lbs}) — ${formatPhp(qpTotal)} | Reason: ${qpRefillReason} | Mode: ${qpRefillMode} | Schedule: ${qpRefillDate} (${qpRefillSlot})`;
        const entry = await createStandaloneRefillTicket({
          customer,
          itemName,
          qty: qpQty,
          total: qpTotal,
          notes,
        });
        onOrderCreated(entry);
        setQuickBuyOpen(false);
        setQpQty(1);
        onNotify(
          `Refilling ticket ${entry.referenceNo} submitted to After-Sales (${qpQty}× ${itemName}).`
        );
      } finally {
        setSubmittingQuick(false);
      }
      return;
    }

    const created = createCustomerOrder({
      customer,
      items: [
        {
          name: itemName,
          qty: qpQty,
          price: qpInfo.unitPrice,
        },
      ],
      total: qpTotal,
    });
    onOrderCreated(created);
    setQuickBuyOpen(false);
    setQpQty(1);
    onNotify(
      `Brand-new order ${created.referenceNo} placed (${qpQty}× ${itemName} · ${qpDeliveryMode}).`
    );
  }

  return (
    <>
      {quickBuyOpen && (
        <div
          className="cp-quick-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Order & Refill Fire Extinguisher"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickBuyOpen(false);
          }}
        >
          <form
            className="cp-quick-popover"
            onSubmit={handleQuickPurchaseSubmit}
          >
            <div className="cp-quick-popover__head">
              <div>
                <strong>
                  {quickMode === 'refill'
                    ? 'Quick Refilling & Recharging'
                    : 'Quick Order (Brand New)'}
                </strong>
                <small>
                  7 Official Fire Extinguisher Types · No order lookup needed
                </small>
              </div>
              <button
                type="button"
                className="cp-btn cp-receipt-btn"
                aria-label="Close Quick Order"
                onClick={() => setQuickBuyOpen(false)}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="cp-quick-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={quickMode === 'brand-new'}
                className={`cp-quick-tab${quickMode === 'brand-new' ? ' cp-quick-tab--active' : ''}`}
                onClick={() => setQuickMode('brand-new')}
              >
                <ShoppingBag size={14} aria-hidden="true" /> Brand-New Order
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={quickMode === 'refill'}
                className={`cp-quick-tab${quickMode === 'refill' ? ' cp-quick-tab--active' : ''}`}
                onClick={() => setQuickMode('refill')}
              >
                <RefreshCw size={14} aria-hidden="true" /> Refilling &amp;
                Recharging
              </button>
            </div>

            <div className="cp-quick-popover__body">
              <label className="cp-service-field cp-service-field--primary">
                <span>Extinguisher Type (7)</span>
                <select
                  className="cp-select"
                  value={qpTypeId}
                  onChange={(e) => handleQpTypeChange(e.target.value)}
                >
                  {REFILLING_PRICELIST.map((ext) => (
                    <option key={ext.id} value={ext.id}>
                      {ext.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="cp-quick-popover__row">
                <label className="cp-service-field">
                  <span>
                    {quickMode === 'refill'
                      ? 'Capacity & 2026 Refill Rate'
                      : 'Capacity & Brand-New Price'}
                  </span>
                  <select
                    className="cp-select"
                    value={qpSizeLbs}
                    onChange={(e) => setQpSizeLbs(e.target.value)}
                  >
                    {qpInfo.type.sizes.map((sz) => (
                      <option key={sz.lbs} value={sz.lbs}>
                        {sz.lbs} —{' '}
                        {formatPhp(
                          quickMode === 'refill' ? sz.price : sz.brandNewPrice
                        )}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="cp-service-field">
                  <span>Qty</span>
                  <div className="cp-qty-stepper">
                    <button
                      type="button"
                      className="cp-qty-btn"
                      aria-label="Decrease purchase quantity"
                      disabled={qpQty <= 1}
                      onClick={() => setQpQty((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <strong>{qpQty}</strong>
                    <button
                      type="button"
                      className="cp-qty-btn"
                      aria-label="Increase purchase quantity"
                      disabled={qpQty >= 200}
                      onClick={() => setQpQty((q) => Math.min(200, q + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {quickMode === 'refill' ? (
                <>
                  <div className="cp-reason-block" style={{ marginBottom: 0 }}>
                    <span className="cp-reason-label">Refill Reason</span>
                    <div className="cp-chip-group">
                      {SERVICE_REASON_PRESETS['Refilling & Recharging'].map(
                        (reason) => (
                          <button
                            key={reason}
                            type="button"
                            className={`cp-chip${qpRefillReason === reason ? ' cp-chip--active' : ''}`}
                            onClick={() => setQpRefillReason(reason)}
                          >
                            {reason}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="cp-quick-popover__refill-grid">
                    <label className="cp-service-field">
                      <span>Service Mode</span>
                      <select
                        className="cp-select"
                        value={qpRefillMode}
                        onChange={(e) => setQpRefillMode(e.target.value)}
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
                        value={qpRefillDate}
                        onChange={(e) => setQpRefillDate(e.target.value)}
                        required
                      />
                    </label>
                    <label className="cp-service-field">
                      <span>Time Window</span>
                      <select
                        className="cp-select"
                        value={qpRefillSlot}
                        onChange={(e) => setQpRefillSlot(e.target.value)}
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </>
              ) : (
                <label className="cp-service-field">
                  <span>Fulfillment</span>
                  <select
                    className="cp-select"
                    value={qpDeliveryMode}
                    onChange={(e) => setQpDeliveryMode(e.target.value)}
                  >
                    <option value="Delivery">Delivery</option>
                    <option value="Alabang Office Pickup">
                      Alabang Office Pickup
                    </option>
                    <option value="Bacoor Plant Pickup">
                      Bacoor Plant Pickup
                    </option>
                  </select>
                </label>
              )}

              <div className="cp-refill-estimate" style={{ marginBottom: 0 }}>
                <strong>
                  {quickMode === 'refill' ? 'Estimated Refill:' : 'Order Total:'}{' '}
                  {formatPhp(qpTotal)}
                </strong>{' '}
                <span>
                  (
                  {quickMode === 'refill'
                    ? `${qpInfo.type.refilledWarrantyYears}y Refilled Warranty`
                    : `${qpInfo.type.brandNewWarrantyYears}y Brand-New Warranty`}
                  )
                </span>
              </div>
            </div>

            <div className="cp-quick-popover__foot">
              <button
                type="submit"
                className="cp-btn cp-btn--primary"
                disabled={submittingQuick}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {quickMode === 'refill' ? (
                  <>
                    <RefreshCw size={14} aria-hidden="true" />{' '}
                    {submittingQuick
                      ? 'Submitting Refill...'
                      : 'Request Refilling & Recharging'}
                  </>
                ) : (
                  <>
                    <ShoppingBag size={14} aria-hidden="true" /> Place Brand-New
                    Order
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {!quickBuyOpen && (
        <button
          type="button"
          className="cp-quick-fab"
          aria-expanded={false}
          aria-label="Quick Order & Refill Fire Extinguisher"
          onClick={() => setQuickBuyOpen(true)}
        >
          <ShoppingBag size={19} aria-hidden="true" />
          <span>Quick Order / Refill</span>
        </button>
      )}
    </>
  );
}
