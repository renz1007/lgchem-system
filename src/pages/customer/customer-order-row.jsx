import { Fragment, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  Copy,
  CreditCard,
  FileText,
  MessageSquare,
  Wrench,
} from 'lucide-react';
import {
  REFILLING_PRICELIST,
  detectExtinguisherFromName,
  getRefillingRate,
} from '@/config/refilling-pricelist';
import {
  cancelCustomerOrder,
  requestOrderFollowUp,
  requestOrderService,
  submitOrderPaymentReference,
} from '@/services/customer-orders-service';
import {
  CANCEL_REASON_PRESETS,
  FOLLOW_UP_CONTACTS,
  FOLLOW_UP_INQUIRY_TYPES,
  SERVICE_MODE_OPTIONS,
  SERVICE_REASON_PRESETS,
  TIME_SLOTS,
  exportSingleOrderPdf,
  formatPhp,
  getOrderTone,
  getTomorrowIso,
} from '@/pages/customer/customer-exports';

function getDefaultServiceMode(type) {
  if (type === 'Installation & Setup' || type === 'Onboarding & Training') {
    return 'On-Site Technician Visit';
  }
  return 'Pickup & Delivery';
}

function getTicketTone(status) {
  const s = String(status || '').trim().toLowerCase();
  if (
    ['completed', 'closed', 'resolved', 'replaced', 'refunded'].includes(s)
  ) {
    return 'success';
  }
  if (s === 'cancelled') return 'danger';
  if (
    [
      'scheduled',
      'in progress',
      'site survey',
      'picked up',
      'in refilling / repair',
      'verifying coverage',
      'inspecting',
      'approved',
    ].includes(s)
  ) {
    return 'info';
  }
  return 'warning';
}

export function CustomerOrderRow({
  order,
  customer,
  isExpanded,
  copiedRef,
  onCopyOrderRef,
  onToggleExpand,
  onOrderUpdated,
  onNotify,
}) {
  const minScheduleDate = useMemo(() => getTomorrowIso(), []);
  const firstItem = order.items?.[0];
  const initialDetected = useMemo(
    () => detectExtinguisherFromName(firstItem?.name || ''),
    [firstItem?.name]
  );

  const [serviceType, setServiceType] = useState('Refilling & Recharging');
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [refillTypeId, setRefillTypeId] = useState(initialDetected.typeId);
  const [refillSizeLbs, setRefillSizeLbs] = useState(initialDetected.sizeLbs);
  const [serviceQty, setServiceQty] = useState(() =>
    Math.max(1, Number(firstItem?.qty || 1))
  );
  const [serviceReason, setServiceReason] = useState(
    SERVICE_REASON_PRESETS['Refilling & Recharging'][0]
  );
  const [serviceMode, setServiceMode] = useState('Pickup & Delivery');
  const [preferredDate, setPreferredDate] = useState(minScheduleDate);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [showOptionalNote, setShowOptionalNote] = useState(false);
  const [serviceNotes, setServiceNotes] = useState('');
  const [followUpInquiry, setFollowUpInquiry] = useState(
    FOLLOW_UP_INQUIRY_TYPES[0]
  );
  const [followUpContact, setFollowUpContact] = useState(FOLLOW_UP_CONTACTS[0]);
  const [cancelDrawerOpen, setCancelDrawerOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASON_PRESETS[0]);
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false);
  const [paymentRefInput, setPaymentRefInput] = useState('');
  const [paymentAmountInput, setPaymentAmountInput] = useState(() =>
    String(Number(order.total || 0))
  );
  const [paymentDateInput, setPaymentDateInput] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [paymentNoteInput, setPaymentNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeRefillInfo = useMemo(
    () => getRefillingRate(refillTypeId, refillSizeLbs),
    [refillTypeId, refillSizeLbs]
  );
  const estimatedRefillTotal = activeRefillInfo.unitPrice * serviceQty;

  const isRefillOrder = String(order.referenceNo || '').startsWith('RFL-');
  const isPendingOrder =
    order.status === 'Processing' || order.status === 'Order Placed';
  const isPendingRefill =
    isRefillOrder &&
    (order.status === 'Service Requested' || isPendingOrder);
  const canCancel = isPendingOrder || isPendingRefill;
  const isCancelled = order.status === 'Cancelled';
  const canRequestService =
    order.status === 'Delivered' ||
    (order.status === 'Service Requested' && !isRefillOrder);
  const liveTicket = order.liveTicket || null;
  const ticketStatus =
    liveTicket?.status ||
    order.serviceRequest?.status ||
    (order.followUpRequest ? 'Open' : null);
  const ticketRef =
    liveTicket?.referenceNo ||
    (order.serviceRequest
      ? order.serviceRequest.ticketId || `AS-${order.referenceNo}`
      : order.followUpRequest
        ? `HD-${order.referenceNo}`
        : null);
  const activeTicketBadge = ticketRef
    ? `${ticketRef} • ${ticketStatus || 'Open'}`
    : null;
  const ticketTone = ticketStatus ? getTicketTone(ticketStatus) : 'info';

  function handleRefillTypeChange(nextTypeId) {
    setRefillTypeId(nextTypeId);
    const nextObj =
      REFILLING_PRICELIST.find((t) => t.id === nextTypeId) ||
      REFILLING_PRICELIST[0];
    if (!nextObj.sizes.some((s) => s.lbs === refillSizeLbs)) {
      setRefillSizeLbs(nextObj.sizes[0].lbs);
    }
  }

  function handleServiceTypeChange(nextType) {
    setServiceType(nextType);
    const presets = SERVICE_REASON_PRESETS[nextType] || [];
    setServiceReason(presets[0] || '');
    setServiceMode(getDefaultServiceMode(nextType));
  }

  function buildStructuredServiceSummary() {
    const items = order.items || [];
    const chosenItem = items[selectedItemIndex] || items[0];
    const parts = [];
    if (serviceType === 'Refilling & Recharging') {
      parts.push(
        `Refill: ${serviceQty}× ${activeRefillInfo.type.shortLabel} (${activeRefillInfo.size.lbs}) — ${formatPhp(estimatedRefillTotal)}`
      );
    } else if (chosenItem) {
      parts.push(`Item: ${serviceQty}× ${chosenItem.name}`);
    }
    if (serviceReason) parts.push(`Reason: ${serviceReason}`);
    if (serviceMode) parts.push(`Mode: ${serviceMode}`);
    if (preferredDate) parts.push(`Schedule: ${preferredDate} (${timeSlot})`);
    if (serviceNotes.trim()) parts.push(`Note: ${serviceNotes.trim()}`);
    return parts.join(' | ');
  }

  function buildFollowUpSummary() {
    const parts = [
      `Inquiry: ${followUpInquiry}`,
      `Contact via: ${followUpContact}`,
    ];
    if (serviceNotes.trim()) parts.push(`Note: ${serviceNotes.trim()}`);
    return parts.join(' | ');
  }

  async function handleSubmitFollowUp(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updated = await requestOrderFollowUp({
        order,
        inquiryType: followUpInquiry,
        contactMethod: followUpContact,
        notes: buildFollowUpSummary(),
      });
      if (updated) onOrderUpdated(updated);
      onNotify(
        `Order inquiry HD-${order.referenceNo} sent to After-Sales Help Desk (${followUpInquiry}).`
      );
      onToggleExpand(null);
      setServiceNotes('');
      setShowOptionalNote(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitService(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const structuredNotes = buildStructuredServiceSummary();
      const updated = await requestOrderService({
        order,
        serviceType,
        notes: structuredNotes,
        estimatedAmount:
          serviceType === 'Refilling & Recharging'
            ? estimatedRefillTotal
            : undefined,
      });
      if (updated) onOrderUpdated(updated);
      onNotify(
        `Service ticket AS-${order.referenceNo} submitted to After-Sales (${serviceType} — ${serviceReason}).`
      );
      onToggleExpand(null);
      setServiceNotes('');
      setShowOptionalNote(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmCancel(e) {
    e.preventDefault();
    if (!canCancel || submitting) return;
    setSubmitting(true);
    try {
      const updated = await cancelCustomerOrder({
        order,
        reason: cancelReason,
      });
      if (updated) {
        onOrderUpdated(updated);
      }
      setCancelDrawerOpen(false);
      onToggleExpand(null);
      onNotify(
        `${isRefillOrder ? 'Refill request' : 'Order'} ${order.referenceNo} has been cancelled (${cancelReason}).`
      );
    } finally {
      setSubmitting(false);
    }
  }

  const paymentMethod = order.checkout?.paymentMethod || '';
  const billingStatus = isCancelled
    ? null
    : order.paymentStatus ||
      (order.status === 'Delivered' || order.status === 'Completed'
        ? 'Paid'
        : 'Unpaid');
  const billingTone =
    billingStatus === 'Paid'
      ? 'success'
      : billingStatus === 'Pending Verification'
        ? 'info'
        : 'warning';
  const canSubmitPayment =
    !isCancelled &&
    billingStatus === 'Unpaid' &&
    Boolean(paymentMethod) &&
    !/cod|cash on delivery/i.test(paymentMethod);

  async function handleSubmitPaymentRef(e) {
    e.preventDefault();
    if (!canSubmitPayment || submitting || !paymentRefInput.trim()) return;
    setSubmitting(true);
    try {
      const updated = await submitOrderPaymentReference({
        order,
        paymentRef: paymentRefInput.trim(),
        amountPaid: Number(paymentAmountInput || order.total || 0),
        paymentDate: paymentDateInput,
        note: paymentNoteInput.trim(),
      });
      if (updated) {
        onOrderUpdated(updated);
      }
      setPaymentDrawerOpen(false);
      setPaymentRefInput('');
      setPaymentNoteInput('');
      onToggleExpand(null);
      onNotify(
        `Payment reference ${paymentRefInput.trim()} submitted for ${order.invoiceRef || order.referenceNo} and synced to Accounting AR.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Fragment>
      <tr
        className={
          isPendingOrder || isPendingRefill ? 'cp-row--active' : undefined
        }
      >
        <td>
          <div className="cp-ref-cell">
            <button
              type="button"
              className="cp-ref-copy"
              title="Click to copy order reference"
              onClick={() => onCopyOrderRef(order.referenceNo)}
            >
              <strong>{order.referenceNo}</strong>
              {copiedRef === order.referenceNo ? (
                <span className="cp-ref-copied">
                  <Check size={11} aria-hidden="true" /> Copied
                </span>
              ) : (
                <Copy size={11} className="cp-ref-icon" aria-hidden="true" />
              )}
            </button>
            {isPendingOrder && <span className="cp-new-badge">Active</span>}
            {order.invoiceRef && (
              <div className="cp-sub-note">
                {order.invoiceRef}
                {order.checkout?.paymentMethod
                  ? ` • ${order.checkout.paymentMethod}`
                  : ''}
              </div>
            )}
          </div>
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
              {order.serviceRequest.type ||
                order.serviceRequest.serviceType ||
                'Service Request'}
            </div>
          )}
          {order.followUpRequest && (
            <div
              style={{
                fontSize: 11,
                color: 'var(--color-text-muted)',
                marginTop: 3,
              }}
            >
              Inquiry HD-{order.referenceNo}: {order.followUpRequest.type}
            </div>
          )}
          {liveTicket && !order.serviceRequest && !order.followUpRequest && (
            <div
              style={{
                fontSize: 11,
                color: 'var(--color-text-muted)',
                marginTop: 3,
              }}
            >
              Ticket {liveTicket.referenceNo}:{' '}
              {liveTicket.category || liveTicket.division || 'After-Sales Service'}
            </div>
          )}
        </td>
        <td>{order.orderDate}</td>
        <td>
          {isPendingOrder ? (
            <div>
              <div className="cp-warranty-pending">Starts on delivery</div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--color-text-muted)',
                }}
              >
                {order.warrantyLabel || 'Pending'}
                {order.warrantyUntil ? ` · Est. ${order.warrantyUntil}` : ''}
              </div>
            </div>
          ) : (
            <>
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
            </>
          )}
        </td>
        <td>
          <strong>{formatPhp(order.total)}</strong>
          {order.agreedPrice && (
            <div
              className="cp-agreed-tag"
              title={`Official: ${formatPhp(order.agreedPrice.officialTotal || order.agreedPrice.officialUnitPrice)}${order.agreedPrice.discountAmount > 0 ? ` · Discount: -${formatPhp(order.agreedPrice.discountAmount)}` : ''}${order.agreedPrice.note ? ` · ${order.agreedPrice.note}` : ''}`}
            >
              {order.agreedPrice.mode === 'percent' &&
              order.agreedPrice.discountPercent > 0
                ? `${order.agreedPrice.discountPercent}% Discount`
                : order.agreedPrice.mode === 'fixed' &&
                    order.agreedPrice.discountAmount > 0
                  ? `-${formatPhp(order.agreedPrice.discountAmount)}`
                  : 'Agreed Price'}
            </div>
          )}
        </td>
        <td>
          <div className="cp-status-stack">
            <span
              className="cp-status-pill"
              data-tone={getOrderTone(order.status)}
            >
              {order.status}
            </span>
            {billingStatus && (
              <span className="cp-billing-pill" data-tone={billingTone}>
                {billingStatus}
              </span>
            )}
            {order.paymentSubmission?.referenceNo && (
              <span className="cp-payment-ref-note">
                Ref: {order.paymentSubmission.referenceNo}
              </span>
            )}
            {isCancelled && order.cancellation?.reason && (
              <span
                className="cp-payment-ref-note"
                title={order.cancellation.reason}
              >
                {order.cancellation.reason}
              </span>
            )}
          </div>
        </td>
        <td>
          <div className="cp-action-stack">
            <div className="cp-action-row">
              <button
                type="button"
                className={`cp-btn cp-order-action-btn${isExpanded && !cancelDrawerOpen && !paymentDrawerOpen ? ' cp-btn--active' : ''}`}
                aria-expanded={isExpanded && !cancelDrawerOpen && !paymentDrawerOpen}
                disabled={isCancelled}
                title={isCancelled ? 'Order cancelled' : undefined}
                onClick={() => {
                  if (isCancelled) return;
                  if (isExpanded && !cancelDrawerOpen && !paymentDrawerOpen) {
                    onToggleExpand(null);
                  } else {
                    setCancelDrawerOpen(false);
                    setPaymentDrawerOpen(false);
                    onToggleExpand(order);
                  }
                }}
              >
                {canRequestService || isCancelled ? (
                  <>
                    <Wrench size={13} aria-hidden="true" />{' '}
                    {order.serviceRequest ? 'New Ticket' : 'Request Service'}
                  </>
                ) : (
                  <>
                    <MessageSquare size={13} aria-hidden="true" />{' '}
                    {order.followUpRequest ? 'New Inquiry' : 'Order Inquiry'}
                  </>
                )}
              </button>
              {canSubmitPayment && (
                <button
                  type="button"
                  className={`cp-btn cp-btn--pay${isExpanded && paymentDrawerOpen ? ' cp-btn--active' : ''}`}
                  title={`Submit payment reference for ${order.invoiceRef || order.referenceNo}`}
                  onClick={() => {
                    if (isExpanded && paymentDrawerOpen) {
                      setPaymentDrawerOpen(false);
                      onToggleExpand(null);
                    } else {
                      setCancelDrawerOpen(false);
                      setPaymentDrawerOpen(true);
                      setPaymentAmountInput(String(Number(order.total || 0)));
                      onToggleExpand(order);
                    }
                  }}
                >
                  <CreditCard size={13} aria-hidden="true" /> Submit Payment Ref
                </button>
              )}
              {canCancel && (
                <button
                  type="button"
                  className={`cp-btn cp-btn--danger cp-receipt-btn${isExpanded && cancelDrawerOpen ? ' cp-btn--active' : ''}`}
                  title={`Cancel ${isRefillOrder ? 'Refill' : 'Order'} ${order.referenceNo}`}
                  aria-label={`Cancel ${isRefillOrder ? 'refill' : 'order'} ${order.referenceNo}`}
                  onClick={() => {
                    if (isExpanded && cancelDrawerOpen) {
                      setCancelDrawerOpen(false);
                      onToggleExpand(null);
                    } else {
                      setPaymentDrawerOpen(false);
                      setCancelDrawerOpen(true);
                      onToggleExpand(order);
                    }
                  }}
                >
                  <Ban size={13} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="cp-btn cp-receipt-btn"
                title={`Save Receipt PDF for ${order.referenceNo}`}
                aria-label={`Save receipt PDF for ${order.referenceNo}`}
                onClick={() => {
                  exportSingleOrderPdf(order, customer);
                  onNotify(`Saved receipt PDF for ${order.referenceNo}.`);
                }}
              >
                <FileText size={13} aria-hidden="true" />
              </button>
            </div>
            {activeTicketBadge && (
              <span
                className="cp-ticket-chip"
                data-tone={ticketTone}
                title={
                  liveTicket?.division
                    ? `${liveTicket.division}${liveTicket.assignedTech ? ` · ${liveTicket.assignedTech}` : ''}`
                    : undefined
                }
              >
                {activeTicketBadge}
              </span>
            )}
          </div>
        </td>
      </tr>

      {isExpanded && paymentDrawerOpen && canSubmitPayment && (
        <tr className="cp-service-row">
          <td colSpan={7}>
            <form className="cp-service-panel" onSubmit={handleSubmitPaymentRef}>
              <div className="cp-service-head">
                <h4>
                  Submit Payment Reference —{' '}
                  <strong>{order.invoiceRef || order.referenceNo}</strong>
                </h4>
                <span className="cp-service-hint">
                  {paymentMethod} · Syncs directly to Accounting AR for verification
                </span>
              </div>
              <div className="cp-payment-grid">
                <label className="cp-service-field">
                  <span>Reference / Check / Transaction # *</span>
                  <input
                    type="text"
                    className="cp-input"
                    required
                    placeholder="e.g. BDO Ref #, Check #, or GCash Ref #"
                    value={paymentRefInput}
                    onChange={(e) => setPaymentRefInput(e.target.value)}
                  />
                </label>
                <label className="cp-service-field">
                  <span>Amount Paid (₱) *</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="cp-input"
                    required
                    value={paymentAmountInput}
                    onChange={(e) => setPaymentAmountInput(e.target.value)}
                  />
                </label>
                <label className="cp-service-field">
                  <span>Payment Date *</span>
                  <input
                    type="date"
                    className="cp-input"
                    required
                    value={paymentDateInput}
                    onChange={(e) => setPaymentDateInput(e.target.value)}
                  />
                </label>
                <label className="cp-service-field">
                  <span>Optional Note</span>
                  <input
                    type="text"
                    className="cp-input"
                    maxLength={120}
                    placeholder="Bank name, deposit branch, or check date"
                    value={paymentNoteInput}
                    onChange={(e) => setPaymentNoteInput(e.target.value)}
                  />
                </label>
              </div>
              <div className="cp-service-actions">
                <button
                  type="submit"
                  className="cp-btn cp-btn--primary"
                  disabled={submitting || !paymentRefInput.trim()}
                >
                  <CreditCard size={13} aria-hidden="true" />{' '}
                  {submitting ? 'Submitting...' : 'Submit Payment Reference'}
                </button>
                <button
                  type="button"
                  className="cp-btn"
                  onClick={() => {
                    setPaymentDrawerOpen(false);
                    onToggleExpand(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </td>
        </tr>
      )}

      {isExpanded && cancelDrawerOpen && canCancel && (
        <tr className="cp-service-row">
          <td colSpan={7}>
            <form className="cp-service-panel" onSubmit={handleConfirmCancel}>
              <div className="cp-service-head">
                <h4>
                  Cancel {isRefillOrder ? 'Refill Request' : 'Order'}{' '}
                  <strong>{order.referenceNo}</strong>
                </h4>
                <span className="cp-service-hint">
                  Marks this {isRefillOrder ? 'refill' : 'order'} as Cancelled
                  and notifies After-Sales
                </span>
              </div>
              <div className="cp-reason-block">
                <span className="cp-reason-label">Reason for Cancellation</span>
                <div className="cp-chip-group">
                  {CANCEL_REASON_PRESETS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      className={`cp-chip${cancelReason === reason ? ' cp-chip--active' : ''}`}
                      onClick={() => setCancelReason(reason)}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>
              <div className="cp-service-actions">
                <button
                  type="submit"
                  className="cp-btn cp-btn--danger"
                  disabled={submitting}
                >
                  <Ban size={13} aria-hidden="true" />{' '}
                  {submitting
                    ? 'Cancelling...'
                    : `Confirm Cancel ${isRefillOrder ? 'Refill' : 'Order'}`}
                </button>
                <button
                  type="button"
                  className="cp-btn"
                  onClick={() => {
                    setCancelDrawerOpen(false);
                    onToggleExpand(null);
                  }}
                >
                  Keep {isRefillOrder ? 'Refill' : 'Order'}
                </button>
              </div>
            </form>
          </td>
        </tr>
      )}

      {isExpanded &&
        !cancelDrawerOpen &&
        !paymentDrawerOpen &&
        !canRequestService &&
        !isCancelled && (
        <tr className="cp-service-row">
          <td colSpan={7}>
            <form className="cp-service-panel" onSubmit={handleSubmitFollowUp}>
              <div className="cp-service-head">
                <h4>
                  Order Inquiry for <strong>{order.referenceNo}</strong>
                </h4>
                <span className="cp-service-hint">
                  Routes to After-Sales Help Desk — no typing required
                </span>
              </div>

              <div className="cp-reason-block">
                <span className="cp-reason-label">Inquiry Type</span>
                <div className="cp-chip-group">
                  {FOLLOW_UP_INQUIRY_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={`cp-chip${followUpInquiry === type ? ' cp-chip--active' : ''}`}
                      onClick={() => setFollowUpInquiry(type)}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cp-reason-block">
                <span className="cp-reason-label">
                  Preferred Contact Method
                </span>
                <div className="cp-chip-group">
                  {FOLLOW_UP_CONTACTS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      className={`cp-chip${followUpContact === method ? ' cp-chip--active' : ''}`}
                      onClick={() => setFollowUpContact(method)}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {showOptionalNote ? (
                <div className="cp-optional-note">
                  <input
                    type="text"
                    className="cp-input"
                    placeholder="Optional delivery landmark, contact number, or urgency note..."
                    value={serviceNotes}
                    onChange={(e) => setServiceNotes(e.target.value)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  className="cp-note-toggle"
                  onClick={() => setShowOptionalNote(true)}
                >
                  + Add optional landmark or urgency note
                </button>
              )}

              <div className="cp-service-footer">
                <div className="cp-service-preview">
                  <strong>Summary:</strong> {buildFollowUpSummary()}
                </div>
                <div className="cp-service-actions">
                  <button
                    type="submit"
                    className="cp-btn cp-btn--primary"
                    disabled={submitting}
                  >
                    {submitting ? 'Sending...' : 'Send Inquiry'}
                  </button>
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={() => onToggleExpand(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </td>
        </tr>
      )}

      {isExpanded &&
        !cancelDrawerOpen &&
        !paymentDrawerOpen &&
        canRequestService && (
        <tr className="cp-service-row">
          <td colSpan={7}>
            <form className="cp-service-panel" onSubmit={handleSubmitService}>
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
                    onChange={(e) => handleServiceTypeChange(e.target.value)}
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
                    <option value="Warranty Claim">Warranty Claim</option>
                    <option value="Return / Exchange">Return / Exchange</option>
                  </select>
                </label>

                {serviceType === 'Refilling & Recharging' ? (
                  <>
                    <label className="cp-service-field">
                      <span>Extinguisher Type (7)</span>
                      <select
                        className="cp-select"
                        value={refillTypeId}
                        onChange={(e) => handleRefillTypeChange(e.target.value)}
                      >
                        {REFILLING_PRICELIST.map((ext) => (
                          <option key={ext.id} value={ext.id}>
                            {ext.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="cp-service-field">
                      <span>Capacity &amp; 2026 Rate</span>
                      <select
                        className="cp-select"
                        value={refillSizeLbs}
                        onChange={(e) => setRefillSizeLbs(e.target.value)}
                      >
                        {activeRefillInfo.type.sizes.map((sz) => (
                          <option key={sz.lbs} value={sz.lbs}>
                            {sz.lbs} — {formatPhp(sz.price)}
                          </option>
                        ))}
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
                        const idx = Number(e.target.value);
                        setSelectedItemIndex(idx);
                        const maxQty = Math.max(
                          1,
                          Number(order.items?.[idx]?.qty || 1)
                        );
                        setServiceQty(maxQty);
                      }}
                    >
                      {(order.items || []).map((item, idx) => (
                        <option key={`${order.id}-opt-${idx}`} value={idx}>
                          {item.name} (Ordered: {item.qty})
                        </option>
                      ))}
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
                      onClick={() => setServiceQty((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <strong>{serviceQty}</strong>
                    <button
                      type="button"
                      className="cp-qty-btn"
                      aria-label="Increase unit count"
                      disabled={
                        serviceType !== 'Refilling & Recharging' &&
                        serviceQty >=
                          Math.max(
                            1,
                            Number(order.items?.[selectedItemIndex]?.qty || 1)
                          )
                      }
                      onClick={() =>
                        setServiceQty((q) =>
                          serviceType === 'Refilling & Recharging'
                            ? Math.min(200, q + 1)
                            : Math.min(
                                Math.max(
                                  1,
                                  Number(
                                    order.items?.[selectedItemIndex]?.qty || 1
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
                    onChange={(e) => setServiceMode(e.target.value)}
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
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                  />
                </label>

                <label className="cp-service-field">
                  <span>Preferred Time</span>
                  <select
                    className="cp-select"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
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
                <span className="cp-reason-label">Select Reason / Scope</span>
                <div className="cp-chip-group">
                  {(SERVICE_REASON_PRESETS[serviceType] || []).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`cp-chip${serviceReason === preset ? ' cp-chip--active' : ''}`}
                      onClick={() => setServiceReason(preset)}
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
                    onChange={(e) => setServiceNotes(e.target.value)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  className="cp-note-toggle"
                  onClick={() => setShowOptionalNote(true)}
                >
                  + Add optional landmark or note
                </button>
              )}

              <div className="cp-service-footer">
                <div className="cp-service-preview">
                  {serviceType === 'Refilling & Recharging' && (
                    <div className="cp-refill-estimate">
                      <strong>
                        Estimated Refill Total: {formatPhp(estimatedRefillTotal)}
                      </strong>{' '}
                      <span>
                        ({serviceQty}× {formatPhp(activeRefillInfo.unitPrice)} •{' '}
                        {activeRefillInfo.type.refilledWarrantyYears}y Refilled
                        Warranty)
                      </span>
                    </div>
                  )}
                  <strong>Summary:</strong> {buildStructuredServiceSummary()}
                </div>
                <div className="cp-service-actions">
                  <button
                    type="submit"
                    className="cp-btn cp-btn--primary"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting...' : 'Submit Ticket'}
                  </button>
                  <button
                    type="button"
                    className="cp-btn"
                    onClick={() => onToggleExpand(null)}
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
}
