import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShoppingBag, Tag, X } from 'lucide-react';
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

const PERCENT_PRESETS = [5, 10, 15, 20];
const AGREEMENT_REF_PRESETS = [
  'Boss Call',
  'Viber / Chat',
  'Loyal Rate',
  'Bulk Quote',
];
const PAYMENT_METHOD_OPTIONS = [
  'COD',
  'Bank Transfer / GCash',
  'Check',
  'Net 30',
  '50/50 2-Gives',
];

function formatEditablePrice(val) {
  return Number(val || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function CustomerQuickOrderModal({ customer, onOrderCreated, onNotify }) {
  const minScheduleDate = useMemo(() => getTomorrowIso(), []);
  const [quickBuyOpen, setQuickBuyOpen] = useState(false);
  const [quickMode, setQuickMode] = useState('brand-new');
  const [qpTypeId, setQpTypeId] = useState(REFILLING_PRICELIST[0].id);
  const [qpSizeLbs, setQpSizeLbs] = useState(REFILLING_PRICELIST[0].sizes[3].lbs);
  const [qpQty, setQpQty] = useState(1);
  const [useAgreedPrice, setUseAgreedPrice] = useState(false);
  const [pricingMode, setPricingMode] = useState('agreed-unit');
  const [pricingValue, setPricingValue] = useState('');
  const [agreedNote, setAgreedNote] = useState('');
  const [qpDeliveryMode, setQpDeliveryMode] = useState('Delivery');
  const [qpPaymentMethod, setQpPaymentMethod] = useState(
    PAYMENT_METHOD_OPTIONS[0]
  );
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
  const officialUnitPrice = qpInfo.unitPrice;
  const officialTotal = officialUnitPrice * qpQty;
  const sanitizedPricingInput = pricingValue.replace(/,/g, '').trim();
  const parsedValue = Number(sanitizedPricingInput);
  const hasNumericValue =
    sanitizedPricingInput !== '' && Number.isFinite(parsedValue);

  const isAgreedPriceValid = useMemo(() => {
    if (!useAgreedPrice) return true;
    if (!hasNumericValue || parsedValue <= 0) return false;
    if (pricingMode === 'percent') return parsedValue <= 100;
    if (pricingMode === 'fixed') return parsedValue < officialTotal;
    return true;
  }, [useAgreedPrice, hasNumericValue, parsedValue, pricingMode, officialTotal]);

  const { qpTotal, effectiveUnitPrice, discountAmount, discountPercent } =
    useMemo(() => {
      if (!useAgreedPrice || !isAgreedPriceValid || !hasNumericValue) {
        return {
          qpTotal: officialTotal,
          effectiveUnitPrice: officialUnitPrice,
          discountAmount: 0,
          discountPercent: 0,
        };
      }
      if (pricingMode === 'percent') {
        const disc = officialTotal * (parsedValue / 100);
        const total = Math.max(0, officialTotal - disc);
        return {
          qpTotal: Number(total.toFixed(2)),
          effectiveUnitPrice: Number((total / Math.max(1, qpQty)).toFixed(2)),
          discountAmount: Number(disc.toFixed(2)),
          discountPercent: Number(parsedValue.toFixed(1)),
        };
      }
      if (pricingMode === 'fixed') {
        const disc = Math.min(parsedValue, officialTotal);
        const total = Math.max(0, officialTotal - disc);
        const pct = officialTotal > 0 ? (disc / officialTotal) * 100 : 0;
        return {
          qpTotal: Number(total.toFixed(2)),
          effectiveUnitPrice: Number((total / Math.max(1, qpQty)).toFixed(2)),
          discountAmount: Number(disc.toFixed(2)),
          discountPercent: Number(pct.toFixed(1)),
        };
      }
      const total = parsedValue * qpQty;
      const disc = Math.max(0, officialTotal - total);
      const pct = officialTotal > 0 ? (disc / officialTotal) * 100 : 0;
      return {
        qpTotal: Number(total.toFixed(2)),
        effectiveUnitPrice: Number(parsedValue.toFixed(2)),
        discountAmount: Number(disc.toFixed(2)),
        discountPercent: Number(pct.toFixed(1)),
      };
    }, [
      useAgreedPrice,
      isAgreedPriceValid,
      hasNumericValue,
      pricingMode,
      parsedValue,
      officialTotal,
      officialUnitPrice,
      qpQty,
    ]);

  const pricingError = useMemo(() => {
    if (!useAgreedPrice) return '';
    if (!hasNumericValue) {
      if (pricingMode === 'percent') return 'Enter a discount percentage (0.1–100%).';
      if (pricingMode === 'fixed') return 'Enter a peso discount amount.';
      return 'Enter the agreed unit price in PHP.';
    }
    if (parsedValue <= 0) return 'Value must be greater than 0.';
    if (pricingMode === 'percent' && parsedValue > 100) {
      return 'Discount percentage cannot exceed 100%.';
    }
    if (pricingMode === 'fixed' && parsedValue >= officialTotal) {
      return `Fixed discount must be less than ${formatPhp(officialTotal)}.`;
    }
    return '';
  }, [useAgreedPrice, hasNumericValue, parsedValue, pricingMode, officialTotal]);

  function getDefaultPricingValue(mode, unitRate) {
    if (mode === 'agreed-unit') return formatEditablePrice(unitRate);
    if (mode === 'percent') return '10';
    return '';
  }

  function handleQuickModeChange(nextMode) {
    setQuickMode(nextMode);
    if (useAgreedPrice) {
      const nextRate =
        nextMode === 'refill'
          ? getRefillingRate(qpTypeId, qpSizeLbs).unitPrice
          : getBrandNewRate(qpTypeId, qpSizeLbs).unitPrice;
      setPricingValue(getDefaultPricingValue(pricingMode, nextRate));
    } else {
      setPricingValue('');
    }
  }

  function handleQpTypeChange(nextTypeId) {
    setQpTypeId(nextTypeId);
    const nextObj =
      REFILLING_PRICELIST.find((t) => t.id === nextTypeId) ||
      REFILLING_PRICELIST[0];
    const nextSize = nextObj.sizes.some((s) => s.lbs === qpSizeLbs)
      ? qpSizeLbs
      : nextObj.sizes[0].lbs;
    setQpSizeLbs(nextSize);
    if (useAgreedPrice) {
      const nextRate =
        quickMode === 'refill'
          ? getRefillingRate(nextTypeId, nextSize).unitPrice
          : getBrandNewRate(nextTypeId, nextSize).unitPrice;
      setPricingValue(getDefaultPricingValue(pricingMode, nextRate));
    } else {
      setPricingValue('');
    }
  }

  function handleQpSizeChange(nextSize) {
    setQpSizeLbs(nextSize);
    if (useAgreedPrice) {
      const nextRate =
        quickMode === 'refill'
          ? getRefillingRate(qpTypeId, nextSize).unitPrice
          : getBrandNewRate(qpTypeId, nextSize).unitPrice;
      setPricingValue(getDefaultPricingValue(pricingMode, nextRate));
    } else {
      setPricingValue('');
    }
  }

  function handlePricingModeChange(nextMode) {
    setPricingMode(nextMode);
    setPricingValue(getDefaultPricingValue(nextMode, officialUnitPrice));
  }

  function resetAgreedPriceFields() {
    setUseAgreedPrice(false);
    setPricingMode('agreed-unit');
    setPricingValue('');
    setAgreedNote('');
  }

  async function handleQuickPurchaseSubmit(e) {
    e.preventDefault();
    if (!isAgreedPriceValid) return;

    const itemName = `${qpInfo.size.lbs} ${qpInfo.type.label}`;
    const agreedPricePayload = useAgreedPrice
      ? {
          mode: pricingMode,
          unitPrice: effectiveUnitPrice,
          officialUnitPrice,
          officialTotal,
          discountAmount,
          discountPercent,
          note: agreedNote.trim() || 'Agreed directly with management/sales',
        }
      : null;

    const pricingSummaryLabel =
      pricingMode === 'percent'
        ? `${discountPercent}% Discount`
        : pricingMode === 'fixed'
          ? `Fixed Discount -${formatPhp(discountAmount)}`
          : `Agreed ${formatPhp(effectiveUnitPrice)}/unit`;

    if (quickMode === 'refill') {
      setSubmittingQuick(true);
      try {
        const priceNote = agreedPricePayload
          ? ` | ${pricingSummaryLabel} (Official: ${formatPhp(officialTotal)} → ${formatPhp(qpTotal)}${agreedNote.trim() ? ` · ${agreedNote.trim()}` : ''})`
          : '';
        const notes = `Refill: ${qpQty}× ${qpInfo.type.shortLabel} (${qpInfo.size.lbs}) — ${formatPhp(qpTotal)}${priceNote} | Reason: ${qpRefillReason} | Mode: ${qpRefillMode} | Schedule: ${qpRefillDate} (${qpRefillSlot})`;
        const entry = await createStandaloneRefillTicket({
          customer,
          itemName,
          qty: qpQty,
          total: qpTotal,
          notes,
          agreedPrice: agreedPricePayload,
          paymentMethod: qpPaymentMethod,
          fulfillment: qpRefillMode,
        });
        onOrderCreated(entry);
        setQuickBuyOpen(false);
        setQpQty(1);
        setQpPaymentMethod(PAYMENT_METHOD_OPTIONS[0]);
        resetAgreedPriceFields();
        onNotify(
          `Refilling ticket ${entry.referenceNo} submitted to After-Sales (${qpQty}× ${itemName} · ${qpPaymentMethod}${agreedPricePayload ? ` · ${pricingSummaryLabel}` : ''}).`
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
          price: effectiveUnitPrice,
        },
      ],
      total: qpTotal,
      agreedPrice: agreedPricePayload,
      checkoutDetails: {
        fulfillment: qpDeliveryMode,
        paymentMethod: qpPaymentMethod,
      },
    });
    onOrderCreated(created);
    setQuickBuyOpen(false);
    setQpQty(1);
    setQpPaymentMethod(PAYMENT_METHOD_OPTIONS[0]);
    resetAgreedPriceFields();
    onNotify(
      `Brand-new order ${created.referenceNo} placed (${qpQty}× ${itemName} · ${qpDeliveryMode} · ${qpPaymentMethod}${agreedPricePayload ? ` · ${pricingSummaryLabel}` : ''}).`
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
                onClick={() => handleQuickModeChange('brand-new')}
              >
                <ShoppingBag size={14} aria-hidden="true" /> Brand-New Order
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={quickMode === 'refill'}
                className={`cp-quick-tab${quickMode === 'refill' ? ' cp-quick-tab--active' : ''}`}
                onClick={() => handleQuickModeChange('refill')}
              >
                <RefreshCw size={14} aria-hidden="true" /> Refilling &amp;
                Recharging
              </button>
            </div>

            <div className="cp-quick-popover__body">
              <label className="cp-service-field">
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
                <label className="cp-service-field cp-service-field--primary">
                  <span>
                    {quickMode === 'refill'
                      ? 'Capacity & 2026 Refill Rate'
                      : 'Capacity & Brand-New Price'}
                  </span>
                  <select
                    className="cp-select"
                    value={qpSizeLbs}
                    onChange={(e) => handleQpSizeChange(e.target.value)}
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

              <div className="cp-agreed-price">
                <label className="cp-agreed-price__toggle">
                  <input
                    type="checkbox"
                    checked={useAgreedPrice}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setUseAgreedPrice(next);
                      if (next) {
                        setPricingValue(
                          getDefaultPricingValue(pricingMode, officialUnitPrice)
                        );
                      } else {
                        resetAgreedPriceFields();
                      }
                    }}
                  />
                  <Tag size={13} aria-hidden="true" />
                  <span>Use agreed price / discount</span>
                  <small>Direct quote or discount from management / sales</small>
                </label>

                {useAgreedPrice && (
                  <>
                    <div
                      className="cp-pricing-modes"
                      role="group"
                      aria-label="Special pricing type"
                    >
                      <button
                        type="button"
                        className={`cp-pricing-mode-btn${pricingMode === 'agreed-unit' ? ' cp-pricing-mode-btn--active' : ''}`}
                        onClick={() => handlePricingModeChange('agreed-unit')}
                      >
                        Agreed Unit Price (₱)
                      </button>
                      <button
                        type="button"
                        className={`cp-pricing-mode-btn${pricingMode === 'percent' ? ' cp-pricing-mode-btn--active' : ''}`}
                        onClick={() => handlePricingModeChange('percent')}
                      >
                        % Discount
                      </button>
                      <button
                        type="button"
                        className={`cp-pricing-mode-btn${pricingMode === 'fixed' ? ' cp-pricing-mode-btn--active' : ''}`}
                        onClick={() => handlePricingModeChange('fixed')}
                      >
                        Fixed Discount (₱)
                      </button>
                    </div>

                    {pricingMode === 'percent' && (
                      <div className="cp-chip-group">
                        {PERCENT_PRESETS.map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            className={`cp-chip${String(pct) === pricingValue ? ' cp-chip--active' : ''}`}
                            onClick={() => setPricingValue(String(pct))}
                          >
                            {pct}% Off
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="cp-agreed-price__grid">
                      <div className="cp-agreed-price__col">
                        <label className="cp-service-field">
                          <span>
                            {pricingMode === 'percent'
                              ? 'Discount (%)'
                              : pricingMode === 'fixed'
                                ? 'Discount Amount (₱)'
                                : 'Agreed Unit Price (₱)'}
                            {discountAmount > 0 && (
                              <em className="cp-agreed-price__savings">
                                Save {formatPhp(discountAmount)}
                                {discountPercent > 0
                                  ? ` (${discountPercent}%)`
                                  : ''}
                              </em>
                            )}
                          </span>
                          <input
                            type="text"
                            className={`cp-input${pricingError ? ' cp-input--error' : ''}`}
                            inputMode="decimal"
                            placeholder={
                              pricingMode === 'percent'
                                ? 'e.g. 10'
                                : pricingMode === 'fixed'
                                  ? `Max < ${formatEditablePrice(officialTotal)}`
                                  : formatEditablePrice(officialUnitPrice)
                            }
                            value={pricingValue}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(
                                /[^0-9.,]/g,
                                ''
                              );
                              setPricingValue(cleaned);
                            }}
                            onBlur={() => {
                              if (
                                pricingMode === 'agreed-unit' &&
                                hasNumericValue &&
                                parsedValue > 0
                              ) {
                                setPricingValue(
                                  formatEditablePrice(parsedValue)
                                );
                              }
                            }}
                            required
                          />
                        </label>
                        {pricingError ? (
                          <span className="cp-agreed-price__error" role="alert">
                            {pricingError}
                          </span>
                        ) : pricingMode === 'agreed-unit' &&
                          effectiveUnitPrice !== officialUnitPrice ? (
                          <span className="cp-agreed-price__compare">
                            Official: <s>{formatPhp(officialUnitPrice)}</s> →{' '}
                            <strong>{formatPhp(effectiveUnitPrice)}</strong>
                            /unit
                          </span>
                        ) : (
                          <span className="cp-agreed-price__compare">
                            Official: {formatPhp(officialUnitPrice)}
                          </span>
                        )}
                      </div>

                      <div className="cp-agreed-price__col">
                        <label className="cp-service-field">
                          <span>Agreement Reference (optional)</span>
                          <input
                            type="text"
                            className="cp-input"
                            maxLength={90}
                            placeholder="Tap a quick chip below or type note..."
                            value={agreedNote}
                            onChange={(e) => setAgreedNote(e.target.value)}
                          />
                        </label>
                        <div
                          className="cp-micro-chips"
                          aria-label="Quick agreement references"
                        >
                          {AGREEMENT_REF_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              className={`cp-micro-chip${agreedNote === preset ? ' cp-micro-chip--active' : ''}`}
                              onClick={() =>
                                setAgreedNote((prev) =>
                                  prev === preset ? '' : preset
                                )
                              }
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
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

                  <div className="cp-quick-popover__two-col">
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
                      <span>Payment Method</span>
                      <select
                        className="cp-select"
                        value={qpPaymentMethod}
                        onChange={(e) => setQpPaymentMethod(e.target.value)}
                      >
                        {PAYMENT_METHOD_OPTIONS.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="cp-quick-popover__two-col">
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
                <div className="cp-quick-popover__two-col">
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
                  <label className="cp-service-field">
                    <span>Payment Method</span>
                    <select
                      className="cp-select"
                      value={qpPaymentMethod}
                      onChange={(e) => setQpPaymentMethod(e.target.value)}
                    >
                      {PAYMENT_METHOD_OPTIONS.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              <div className="cp-refill-estimate" style={{ marginBottom: 0 }}>
                <div className="cp-refill-estimate__meta">
                  <span className="cp-refill-estimate__label">
                    {quickMode === 'refill' ? 'Estimated Refill' : 'Order Total'} ·{' '}
                    {qpQty} {qpQty === 1 ? 'unit' : 'units'}
                  </span>
                  <span className="cp-refill-estimate__sub">
                    {qpQty} × {formatPhp(effectiveUnitPrice)} ·{' '}
                    {useAgreedPrice
                      ? pricingMode === 'percent' && discountPercent > 0
                        ? `${discountPercent}% Off · `
                        : pricingMode === 'fixed' && discountAmount > 0
                          ? `-${formatPhp(discountAmount)} · `
                          : 'Agreed Price · '
                      : ''}
                    {quickMode === 'refill'
                      ? `${qpInfo.type.refilledWarrantyYears}y Refilled Warranty`
                      : `${qpInfo.type.brandNewWarrantyYears}y Brand-New Warranty`}
                  </span>
                </div>
                <div className="cp-refill-estimate__amount">
                  {useAgreedPrice &&
                    isAgreedPriceValid &&
                    qpTotal !== officialTotal && (
                      <span className="cp-estimate-strike">
                        {formatPhp(officialTotal)}
                      </span>
                    )}
                  <strong>{formatPhp(qpTotal)}</strong>
                </div>
              </div>
            </div>

            <div className="cp-quick-popover__foot">
              <button
                type="submit"
                className="cp-btn cp-btn--primary"
                disabled={submittingQuick || !isAgreedPriceValid}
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
