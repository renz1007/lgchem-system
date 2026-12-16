import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { computeOrderWarrantySummary } from '@/services/customer-orders-service';

const FULFILLMENT_OPTIONS = [
  'Standard Delivery',
  'Alabang Main Office Pickup',
  'Bacoor Plant Pickup',
];

const PAYMENT_METHODS = [
  'Cash on Delivery (COD)',
  'Bank Transfer',
  'Check Payment',
  'GCash',
  'Company Terms (Net 30)',
  '50/50 2-Gives (50% DP, 50% Upon Delivery)',
];

function formatPhp(value) {
  return `₱${Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function StoreCheckoutModal({
  isOpen,
  customer,
  items,
  total,
  confirmedOrder,
  onClose,
  onConfirmOrder,
}) {
  const [fulfillment, setFulfillment] = useState(FULFILLMENT_OPTIONS[0]);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [checkDetails, setCheckDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || confirmedOrder) return;
    setFulfillment(FULFILLMENT_OPTIONS[0]);
    setPaymentMethod(PAYMENT_METHODS[0]);
    setContactName(customer?.name || customer?.username || '');
    setContactPhone(customer?.phone || '');
    setContactEmail(customer?.email || '');
    setDeliveryAddress(customer?.address || '');
    setCheckDetails('');
    setNotes('');
    setError('');
  }, [isOpen, customer, confirmedOrder]);

  if (!isOpen) return null;

  const isDelivery = fulfillment === 'Standard Delivery';
  const isCheckPayment = paymentMethod === 'Check Payment';
  const totalQty = items.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const warranty = computeOrderWarrantySummary(items, new Date(), 'brand-new');

  function handleSubmit(event) {
    event.preventDefault();
    if (!contactName.trim()) {
      setError('Please enter a recipient or company name.');
      return;
    }
    if (!contactPhone.trim()) {
      setError('Please enter a contact phone number.');
      return;
    }
    if (isDelivery && !deliveryAddress.trim()) {
      setError('Please enter a delivery address for Standard Delivery.');
      return;
    }
    setError('');
    const combinedNotes = [
      isCheckPayment && checkDetails.trim()
        ? `Check: ${checkDetails.trim()}`
        : '',
      notes.trim(),
    ]
      .filter(Boolean)
      .join(' • ');

    onConfirmOrder({
      fulfillment,
      paymentMethod,
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      contactEmail: contactEmail.trim(),
      deliveryAddress: isDelivery ? deliveryAddress.trim() : fulfillment,
      notes: combinedNotes,
    });
  }

  return (
    <div
      className="st-product-modal-overlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="st-product-modal st-checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkoutModalHeading"
      >
        <div className="st-checkout-modal__head">
          <div>
            <h2 id="checkoutModalHeading">
              {confirmedOrder ? (
                <>
                  <CheckCircle2 size={20} aria-hidden="true" /> Order Confirmed
                </>
              ) : (
                <>
                  <PackageCheck size={20} aria-hidden="true" /> Review &amp;
                  Checkout
                </>
              )}
            </h2>
            <p className="st-checkout-modal__sub">
              {confirmedOrder
                ? 'Synced automatically to Customer Portal, Sales, and Accounting AR.'
                : `${totalQty} item(s) • Estimated warranty: ${warranty.warrantyLabel}`}
            </p>
          </div>
          <button
            type="button"
            className="st-close-cart"
            aria-label="Close checkout"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="st-checkout-confirm">
            <div className="st-checkout-confirm__banner">
              <div>
                <span>Order Reference</span>
                <strong>{confirmedOrder.referenceNo}</strong>
              </div>
              <div>
                <span>Invoice Reference</span>
                <strong>{confirmedOrder.invoiceRef || 'Pending'}</strong>
              </div>
              <div>
                <span>Total Amount</span>
                <strong>{formatPhp(confirmedOrder.total)}</strong>
              </div>
            </div>

            <div className="st-checkout-confirm__meta">
              <div>
                <Truck size={15} aria-hidden="true" />{' '}
                <strong>Fulfillment:</strong>{' '}
                {confirmedOrder.checkout?.fulfillment || 'Standard Delivery'}
                {confirmedOrder.checkout?.deliveryAddress
                  ? ` — ${confirmedOrder.checkout.deliveryAddress}`
                  : ''}
              </div>
              <div>
                <ShieldCheck size={15} aria-hidden="true" />{' '}
                <strong>Payment:</strong>{' '}
                {confirmedOrder.checkout?.paymentMethod ||
                  'Cash on Delivery (COD)'}
              </div>
              <div>
                <MapPin size={15} aria-hidden="true" />{' '}
                <strong>Warranty Coverage:</strong>{' '}
                {confirmedOrder.warrantyLabel} (until{' '}
                {confirmedOrder.warrantyUntil})
              </div>
            </div>

            <div className="st-checkout-confirm__actions">
              <Link
                to="/customer"
                className="st-checkout-btn-primary"
                onClick={onClose}
              >
                Track in Customer Portal
              </Link>
              <button
                type="button"
                className="st-checkout-btn-soft"
                onClick={onClose}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          <form className="st-checkout-form" onSubmit={handleSubmit}>
            <div className="st-checkout-items">
              {items.map((item) => (
                <div key={item.index} className="st-checkout-item">
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      {item.qty} × {formatPhp(item.price)}
                    </span>
                  </div>
                  <b>{formatPhp(Number(item.price || 0) * Number(item.qty || 1))}</b>
                </div>
              ))}
            </div>

            <div className="st-checkout-grid">
              <label className="st-checkout-field">
                <span>Fulfillment</span>
                <select
                  value={fulfillment}
                  onChange={(e) => setFulfillment(e.target.value)}
                >
                  {FULFILLMENT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="st-checkout-field">
                <span>Payment Method</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {PAYMENT_METHODS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="st-checkout-field">
                <span>Recipient / Company Name *</span>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="e.g. Metro Logistics Corp."
                  required
                />
              </label>

              <label className="st-checkout-field">
                <span>Contact Phone *</span>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g. 0917 123 4567"
                  required
                />
              </label>
            </div>

            {isDelivery && (
              <label className="st-checkout-field">
                <span>Delivery Address *</span>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Street, Barangay, City / Province"
                  required
                />
              </label>
            )}

            {isCheckPayment && (
              <label className="st-checkout-field">
                <span>Check Details (Bank / Check No., Optional)</span>
                <input
                  type="text"
                  value={checkDetails}
                  onChange={(e) => setCheckDetails(e.target.value)}
                  placeholder="e.g. BDO #0012456 (payable to LGChem Trading & Manufacturing)"
                />
              </label>
            )}

            <label className="st-checkout-field">
              <span>Order Notes (Optional)</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions, BFP inspection notes, or PO reference"
              />
            </label>

            {error && <p className="st-checkout-error">{error}</p>}

            <div className="st-checkout-form__foot">
              <div>
                <span>Total Payment</span>
                <strong>{formatPhp(total)}</strong>
              </div>
              <div className="st-checkout-form__btns">
                <button
                  type="button"
                  className="st-checkout-btn-soft"
                  onClick={onClose}
                >
                  Back to Cart
                </button>
                <button type="submit" className="st-checkout-btn-primary">
                  Place Order ({totalQty})
                </button>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
