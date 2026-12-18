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
  AGREEMENT_REF_PRESETS,
  FULFILLMENT_OPTIONS,
  PERCENT_PRESETS,
  getAvailablePaymentMethods,
  saveCustomerContactDetails,
} from '@/utils/customer-profile';
import {
  SERVICE_MODE_OPTIONS,
  SERVICE_REASON_PRESETS,
  TIME_SLOTS,
  formatPhp,
  getTomorrowIso,
} from '@/pages/customer/customer-exports';

export function CustomerQuickOrderModal({ customer, onOrderCreated, onNotify }) {
  const minScheduleDate = useMemo(() => getTomorrowIso(), []);
  const paymentMethods = useMemo(
    () => getAvailablePaymentMethods(customer),
    [customer]
  );
  const [quickBuyOpen, setQuickBuyOpen] = useState(false);
  const [quickMode, setQuickMode] = useState('brand-new');
  const [qpTypeId, setQpTypeId] = useState(REFILLING_PRICELIST[0].id);
  const [qpSizeLbs, setQpSizeLbs] = useState(REFILLING_PRICELIST[0].sizes[3].lbs);
  const [qpQty, setQpQty] = useState(1);
  const [useAgreedPrice, setUseAgreedPrice] = useState(false);
  const [pricingMode, setPricingMode] = useState('agreed-unit');
  const [pricingValue, setPricingValue] = useState('');
  const [agreedNote, setAgreedNote] = useState('');
  const [qpDeliveryMode, setQpDeliveryMode] = useState(FULFILLMENT_OPTIONS[0]);
  const [qpPaymentMethod, setQpPaymentMethod] = useState(paymentMethods[0]);
  const [qpRefillMode, setQpRefillMode] = useState('Pickup & Delivery');
  const [qpRefillReason, setQpRefillReason] = useState(
    SERVICE_REASON_PRESETS['Refilling & Recharging'][0]
  );
  const [qpRefillDate, setQpRefillDate] = useState(minScheduleDate);
  const [qpRefillSlot, setQpRefillSlot] = useState(TIME_SLOTS[0]);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [checkDetails, setCheckDetails] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingQuick, setSubmittingQuick] = useState(false);

  useEffect(() => {
    if (!quickBuyOpen) return undefined;
    setQpDeliveryMode(FULFILLMENT_OPTIONS[0]);
    setQpPaymentMethod(paymentMethods[0]);
    setContactName(customer?.name || customer?.username || '');
    setContactPhone(customer?.phone || '');
    setDeliveryAddress(customer?.address || '');
    setCheckDetails('');
    setOrderNotes('');
    setUseAgreedPrice(false);
    setPricingMode('agreed-unit');
    setPricingValue('');
    setAgreedNote('');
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
  }, [quickBuyOpen, customer, paymentMethods]);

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
    if (!agreedNote.trim()) return false;
    if (pricingMode === 'percent') return parsedValue <= 100;
    if (pricingMode === 'fixed') return parsedValue < officialTotal;
    return true;
  }, [
    useAgreedPrice,
    hasNumericValue,
    parsedValue,
    agreedNote,
    pricingMode,
    officialTotal,
  ]);

  const { qpTotal, effectiveUnitPrice, discountAmount, discountPercent } =
    useMemo(() => {
      if (!useAgreedPrice || !hasNumericValue || parsedValue <= 0) {
        return {
          qpTotal: officialTotal,
          effectiveUnitPrice: officialUnitPrice,
          discountAmount: 0,
          discountPercent: 0,
        };
      }
      if (pricingMode === 'percent') {
        if (parsedValue > 100) {
          return {
            qpTotal: officialTotal,
            effectiveUnitPrice: officialUnitPrice,
            discountAmount: 0,
            discountPercent: 0,
          };
        }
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
        if (parsedValue >= officialTotal) {
          return {
            qpTotal: officialTotal,
            effectiveUnitPrice: officialUnitPrice,
            discountAmount: 0,
            discountPercent: 0,
          };
        }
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
      hasNumericValue,
      pricingMode,
      parsedValue,
      officialTotal,
      officialUnitPrice,
      qpQty,
    ]);

  function handleQuickModeChange(nextMode) {
    setQuickMode(nextMode);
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
  }

  function handleQpSizeChange(nextSize) {
    setQpSizeLbs(nextSize);
  }

  async function handleQuickPurchaseSubmit(e) {
    e.preventDefault();
    if (!isAgreedPriceValid) return;

    const itemName = `${qpInfo.size.lbs} ${qpInfo.type.label}`;
    const isBrandNewDelivery =
      quickMode !== 'refill' && qpDeliveryMode === 'Delivery';
    const isCheckPayment = qpPaymentMethod === 'Check';
    if (!contactName.trim() || !contactPhone.trim()) return;
    if (isBrandNewDelivery && !deliveryAddress.trim()) return;

    saveCustomerContactDetails(customer, {
      name: contactName.trim(),
      phone: contactPhone.trim(),
      address: isBrandNewDelivery ? deliveryAddress.trim() : '',
    });

    const agreedPricePayload = useAgreedPrice
      ? {
          mode: pricingMode,
          unitPrice: effectiveUnitPrice,
          officialUnitPrice,
          officialTotal,
          discountAmount,
          discountPercent,
          note: agreedNote.trim(),
        }
      : null;

    const extraNotes = [
      isCheckPayment && checkDetails.trim()
        ? `Check: ${checkDetails.trim()}`
        : '',
      orderNotes.trim(),
    ]
      .filter(Boolean)
      .join(' • ');

    if (quickMode === 'refill') {
      setSubmittingQuick(true);
      try {
        const notes = `Refill: ${qpQty}× ${qpInfo.type.shortLabel} (${qpInfo.size.lbs}) — ${formatPhp(qpTotal)} | Reason: ${qpRefillReason} | Mode: ${qpRefillMode} | Schedule: ${qpRefillDate} (${qpRefillSlot}) | Contact: ${contactName.trim()} (${contactPhone.trim()})${extraNotes ? ` | ${extraNotes}` : ''}`;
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
        setQpPaymentMethod(paymentMethods[0]);
        onNotify(
          entry.status === 'Pending Price Approval'
            ? `Refill ${entry.referenceNo} submitted for Sales price approval.`
            : `Refilling ticket ${entry.referenceNo} submitted to After-Sales (${qpQty}× ${itemName} · ${qpPaymentMethod}).`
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
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: customer?.email || '',
        deliveryAddress: isBrandNewDelivery
          ? deliveryAddress.trim()
          : qpDeliveryMode,
        notes: extraNotes,
      },
    });
    onOrderCreated(created);
    setQuickBuyOpen(false);
    setQpQty(1);
    setQpPaymentMethod(paymentMethods[0]);
    onNotify(
      created.status === 'Pending Price Approval'
        ? `Order ${created.referenceNo} submitted for Sales price approval.`
        : `Brand-new order ${created.referenceNo} placed (${qpQty}× ${itemName} · ${qpDeliveryMode} · ${qpPaymentMethod}).`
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
                      if (next && !pricingValue) {
                        setPricingValue(
                          pricingMode === 'percent'
                            ? '10'
                            : pricingMode === 'agreed-unit'
                              ? String(officialUnitPrice.toFixed(2))
                              : ''
                        );
                      }
                    }}
                  />
                  <Tag size={13} aria-hidden="true" />
                  <span>Use agreed price / discount</span>
                  <small>Requires Sales approval before invoicing</small>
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
                        onClick={() => {
                          setPricingMode('agreed-unit');
                          setPricingValue(String(officialUnitPrice.toFixed(2)));
                        }}
                      >
                        Agreed Unit Price (₱)
                      </button>
                      <button
                        type="button"
                        className={`cp-pricing-mode-btn${pricingMode === 'percent' ? ' cp-pricing-mode-btn--active' : ''}`}
                        onClick={() => {
                          setPricingMode('percent');
                          setPricingValue('10');
                        }}
                      >
                        % Discount
                      </button>
                      <button
                        type="button"
                        className={`cp-pricing-mode-btn${pricingMode === 'fixed' ? ' cp-pricing-mode-btn--active' : ''}`}
                        onClick={() => {
                          setPricingMode('fixed');
                          setPricingValue('');
                        }}
                      >
                        Fixed Discount (₱)
                      </button>
                    </div>

                    <div className="cp-agreed-price__grid">
                      <div className="cp-agreed-price__col">
                        <label className="cp-service-field">
                          <span>
                            {pricingMode === 'percent'
                              ? 'Discount (%) *'
                              : pricingMode === 'fixed'
                                ? 'Discount Amount (₱) *'
                                : 'Agreed Unit Price (₱) *'}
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
                            className="cp-input"
                            inputMode="decimal"
                            placeholder={
                              pricingMode === 'percent'
                                ? 'e.g. 10'
                                : pricingMode === 'fixed'
                                  ? `Max < ${officialTotal.toFixed(2)}`
                                  : officialUnitPrice.toFixed(2)
                            }
                            value={pricingValue}
                            onChange={(e) =>
                              setPricingValue(
                                e.target.value.replace(/[^0-9.,]/g, '')
                              )
                            }
                            required
                          />
                        </label>
                        {pricingMode === 'percent' && (
                          <div
                            className="cp-micro-chips"
                            aria-label="Quick discount presets"
                          >
                            {PERCENT_PRESETS.map((pct) => (
                              <button
                                key={pct}
                                type="button"
                                className={`cp-micro-chip${String(pct) === pricingValue ? ' cp-micro-chip--active' : ''}`}
                                onClick={() => setPricingValue(String(pct))}
                              >
                                {pct}% Off
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="cp-agreed-price__col">
                        <label className="cp-service-field">
                          <span>Agreement Reference *</span>
                          <input
                            type="text"
                            className="cp-input"
                            maxLength={90}
                            placeholder="Tap a quick chip below or type note..."
                            value={agreedNote}
                            onChange={(e) => setAgreedNote(e.target.value)}
                            required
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
                      {FULFILLMENT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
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
                      {paymentMethods.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              <div className="cp-quick-popover__two-col">
                <label className="cp-service-field">
                  <span>Recipient / Company Name *</span>
                  <input
                    type="text"
                    className="cp-input"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Metro Logistics Corp."
                    required
                  />
                </label>
                <label className="cp-service-field">
                  <span>Contact Phone *</span>
                  <input
                    type="text"
                    className="cp-input"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="e.g. 0917 123 4567"
                    required
                  />
                </label>
              </div>

              {quickMode !== 'refill' && qpDeliveryMode === 'Delivery' && (
                <label className="cp-service-field">
                  <span>Delivery Address *</span>
                  <input
                    type="text"
                    className="cp-input"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Street, Barangay, City / Province"
                    required
                  />
                </label>
              )}

              {qpPaymentMethod === 'Check' && (
                <label className="cp-service-field">
                  <span>Check Details (Bank / Check No., Optional)</span>
                  <input
                    type="text"
                    className="cp-input"
                    value={checkDetails}
                    onChange={(e) => setCheckDetails(e.target.value)}
                    placeholder="e.g. BDO #0012456 (payable to LGChem Trading & Manufacturing)"
                  />
                </label>
              )}

              <label className="cp-service-field">
                <span>Order Notes (Optional)</span>
                <input
                  type="text"
                  className="cp-input"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Delivery instructions, BFP inspection notes, or PO reference"
                />
              </label>

              <div className="cp-refill-estimate" style={{ marginBottom: 0 }}>
                <div className="cp-refill-estimate__meta">
                  <span className="cp-refill-estimate__label">
                    {quickMode === 'refill' ? 'Estimated Refill' : 'Order Total'} ·{' '}
                    {qpQty} {qpQty === 1 ? 'unit' : 'units'}
                  </span>
                  <span className="cp-refill-estimate__sub">
                    {qpQty} × {formatPhp(effectiveUnitPrice)} ·{' '}
                    {quickMode === 'refill'
                      ? `${qpInfo.type.refilledWarrantyYears}y Refilled Warranty`
                      : `${qpInfo.type.brandNewWarrantyYears}y Brand-New Warranty`}
                  </span>
                </div>
                <div className="cp-refill-estimate__amount">
                  {useAgreedPrice && hasNumericValue && qpTotal !== officialTotal && (
                    <span className="cp-estimate-strike">
                      {formatPhp(officialTotal)}
                    </span>
                  )}
                  <strong>{formatPhp(qpTotal)}</strong>
                </div>
              </div>

              <p className="cp-quick-quote-note">
                {useAgreedPrice
                  ? 'Orders with a requested price override will be submitted as Pending Price Approval for Sales review.'
                  : 'Need a bulk or negotiated corporate rate? Check "Use agreed price / discount" above or contact Sales.'}
              </p>
            </div>

            <div className="cp-quick-popover__foot">
              <div className="cp-quick-foot-total">
                <div>
                  <span>Total Payment</span>
                  <small>
                    {qpQty} × {formatPhp(effectiveUnitPrice)} ={' '}
                    {formatPhp(qpTotal)}
                  </small>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  {useAgreedPrice && hasNumericValue && qpTotal !== officialTotal && (
                    <span className="cp-estimate-strike">
                      {formatPhp(officialTotal)}
                    </span>
                  )}
                  <strong>{formatPhp(qpTotal)}</strong>
                </div>
              </div>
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
