import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from "lucide-react";
import { computeOrderWarrantySummary } from "@/services/customer-orders-service";
import {
  AGREEMENT_REF_PRESETS,
  FULFILLMENT_OPTIONS,
  PERCENT_PRESETS,
  getAvailablePaymentMethods,
  saveCustomerContactDetails,
} from "@/utils/customer-profile";

function formatPhp(value) {
  return `₱${Number(value || 0).toLocaleString("en-PH", {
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
  const paymentMethods = useMemo(
    () => getAvailablePaymentMethods(customer),
    [customer]
  );
  const [fulfillment, setFulfillment] = useState(FULFILLMENT_OPTIONS[0]);
  const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0]);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [checkDetails, setCheckDetails] = useState("");
  const [notes, setNotes] = useState("");
  const [useAgreedPrice, setUseAgreedPrice] = useState(false);
  const [pricingMode, setPricingMode] = useState("percent");
  const [pricingValue, setPricingValue] = useState("");
  const [agreedNote, setAgreedNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || confirmedOrder) return;
    setFulfillment(FULFILLMENT_OPTIONS[0]);
    setPaymentMethod(paymentMethods[0]);
    setContactName(customer?.name || customer?.username || "");
    setContactPhone(customer?.phone || "");
    setContactEmail(customer?.email || "");
    setDeliveryAddress(customer?.address || "");
    setCheckDetails("");
    setNotes("");
    setUseAgreedPrice(false);
    setPricingMode("percent");
    setPricingValue("");
    setAgreedNote("");
    setError("");
  }, [isOpen, customer, confirmedOrder, paymentMethods]);

  const officialTotal = Number(total || 0);
  const parsedPricing = Number(pricingValue.replace(/,/g, "").trim());
  const hasNumericPricing =
    pricingValue.trim() !== "" && Number.isFinite(parsedPricing);

  const isAgreedPriceValid = useMemo(() => {
    if (!useAgreedPrice) return true;
    if (!hasNumericPricing || parsedPricing <= 0) return false;
    if (!agreedNote.trim()) return false;
    if (pricingMode === "percent") return parsedPricing <= 100;
    if (pricingMode === "fixed") return parsedPricing < officialTotal;
    return true;
  }, [
    useAgreedPrice,
    hasNumericPricing,
    parsedPricing,
    agreedNote,
    pricingMode,
    officialTotal,
  ]);

  const { finalTotal, discountAmount, discountPercent } = useMemo(() => {
    if (!useAgreedPrice || !hasNumericPricing || parsedPricing <= 0) {
      return {
        finalTotal: officialTotal,
        discountAmount: 0,
        discountPercent: 0,
      };
    }
    if (pricingMode === "percent") {
      if (parsedPricing > 100) {
        return { finalTotal: officialTotal, discountAmount: 0, discountPercent: 0 };
      }
      const disc = officialTotal * (parsedPricing / 100);
      const next = Math.max(0, officialTotal - disc);
      return {
        finalTotal: Number(next.toFixed(2)),
        discountAmount: Number(disc.toFixed(2)),
        discountPercent: Number(parsedPricing.toFixed(1)),
      };
    }
    if (pricingMode === "fixed") {
      if (parsedPricing >= officialTotal) {
        return { finalTotal: officialTotal, discountAmount: 0, discountPercent: 0 };
      }
      const disc = Math.min(parsedPricing, officialTotal);
      const next = Math.max(0, officialTotal - disc);
      const pct = officialTotal > 0 ? (disc / officialTotal) * 100 : 0;
      return {
        finalTotal: Number(next.toFixed(2)),
        discountAmount: Number(disc.toFixed(2)),
        discountPercent: Number(pct.toFixed(1)),
      };
    }
    const next = Math.max(0, parsedPricing);
    const disc = Math.max(0, officialTotal - next);
    const pct = officialTotal > 0 ? (disc / officialTotal) * 100 : 0;
    return {
      finalTotal: Number(next.toFixed(2)),
      discountAmount: Number(disc.toFixed(2)),
      discountPercent: Number(pct.toFixed(1)),
    };
  }, [
    useAgreedPrice,
    hasNumericPricing,
    pricingMode,
    parsedPricing,
    officialTotal,
  ]);

  if (!isOpen) return null;

  const isDelivery = fulfillment === "Delivery";
  const isCheckPayment = paymentMethod === "Check";
  const totalQty = items.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const warranty = computeOrderWarrantySummary(items, new Date(), "brand-new");

  function handleSubmit(event) {
    event.preventDefault();
    if (!contactName.trim()) {
      setError("Please enter a recipient or company name.");
      return;
    }
    if (!contactPhone.trim()) {
      setError("Please enter a contact phone number.");
      return;
    }
    if (isDelivery && !deliveryAddress.trim()) {
      setError("Please enter a delivery address for Delivery.");
      return;
    }
    if (useAgreedPrice && (!hasNumericPricing || parsedPricing <= 0)) {
      setError("Please enter a valid agreed price or discount value.");
      return;
    }
    if (useAgreedPrice && !agreedNote.trim()) {
      setError(
        "Agreement Reference is required when requesting an agreed price or discount."
      );
      return;
    }
    if (!isAgreedPriceValid) {
      setError("Please check your discount value (must be within official total).");
      return;
    }
    setError("");
    const combinedNotes = [
      isCheckPayment && checkDetails.trim()
        ? `Check: ${checkDetails.trim()}`
        : "",
      notes.trim(),
    ]
      .filter(Boolean)
      .join(" • ");

    saveCustomerContactDetails(customer, {
      name: contactName.trim(),
      phone: contactPhone.trim(),
      address: isDelivery ? deliveryAddress.trim() : "",
    });

    const agreedPrice = useAgreedPrice
      ? {
          mode: pricingMode,
          unitPrice:
            totalQty > 0 ? Number((finalTotal / totalQty).toFixed(2)) : finalTotal,
          officialUnitPrice:
            totalQty > 0
              ? Number((officialTotal / totalQty).toFixed(2))
              : officialTotal,
          officialTotal,
          discountAmount,
          discountPercent,
          note: agreedNote.trim(),
        }
      : null;

    onConfirmOrder({
      fulfillment,
      paymentMethod,
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      contactEmail: contactEmail.trim(),
      deliveryAddress: isDelivery ? deliveryAddress.trim() : fulfillment,
      notes: combinedNotes,
      agreedPrice,
      finalTotal,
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
                ? "Synced automatically to Customer Portal, Sales, and Accounting AR."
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
                <strong>{confirmedOrder.invoiceRef || "Pending"}</strong>
              </div>
              <div>
                <span>Total Amount</span>
                <strong>{formatPhp(confirmedOrder.total)}</strong>
              </div>
            </div>

            <div className="st-checkout-confirm__meta">
              <div>
                <Truck size={15} aria-hidden="true" />{" "}
                <strong>Fulfillment:</strong>{" "}
                {confirmedOrder.checkout?.fulfillment || "Standard Delivery"}
                {confirmedOrder.checkout?.deliveryAddress
                  ? ` — ${confirmedOrder.checkout.deliveryAddress}`
                  : ""}
              </div>
              <div>
                <ShieldCheck size={15} aria-hidden="true" />{" "}
                <strong>Payment:</strong>{" "}
                {confirmedOrder.checkout?.paymentMethod || "COD"}
              </div>
              <div>
                <MapPin size={15} aria-hidden="true" />{" "}
                <strong>Warranty Coverage:</strong>{" "}
                {confirmedOrder.warrantyLabel} (until{" "}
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
                  <b>
                    {formatPhp(Number(item.price || 0) * Number(item.qty || 1))}
                  </b>
                </div>
              ))}
            </div>

            <div className="st-agreed-box">
              <label className="st-agreed-toggle">
                <input
                  type="checkbox"
                  checked={useAgreedPrice}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setUseAgreedPrice(checked);
                    if (checked && !pricingValue) {
                      setPricingValue(pricingMode === "percent" ? "10" : "");
                    }
                  }}
                />
                <Tag size={13} aria-hidden="true" />
                <span>Use agreed price / discount</span>
                <small>Requires Sales approval before invoicing</small>
              </label>

              {useAgreedPrice && (
                <div className="st-agreed-body">
                  <div
                    className="st-pricing-modes"
                    role="group"
                    aria-label="Special pricing type"
                  >
                    <button
                      type="button"
                      className={`st-pricing-mode-btn${pricingMode === "agreed-total" ? " active" : ""}`}
                      onClick={() => {
                        setPricingMode("agreed-total");
                        setPricingValue(String(officialTotal.toFixed(2)));
                      }}
                    >
                      Agreed Total (₱)
                    </button>
                    <button
                      type="button"
                      className={`st-pricing-mode-btn${pricingMode === "percent" ? " active" : ""}`}
                      onClick={() => {
                        setPricingMode("percent");
                        setPricingValue("10");
                      }}
                    >
                      % Discount
                    </button>
                    <button
                      type="button"
                      className={`st-pricing-mode-btn${pricingMode === "fixed" ? " active" : ""}`}
                      onClick={() => {
                        setPricingMode("fixed");
                        setPricingValue("");
                      }}
                    >
                      Fixed Discount (₱)
                    </button>
                  </div>

                  <div className="st-checkout-grid">
                    <div className="st-agreed-col">
                      <label className="st-checkout-field">
                        <span>
                          {pricingMode === "percent"
                            ? "Discount (%) *"
                            : pricingMode === "fixed"
                              ? "Discount Amount (₱) *"
                              : "Agreed Total (₱) *"}
                          {discountAmount > 0 && (
                            <em className="st-agreed-savings">
                              Save {formatPhp(discountAmount)}
                              {discountPercent > 0
                                ? ` (${discountPercent}%)`
                                : ""}
                            </em>
                          )}
                        </span>
                        <input
                          type="text"
                          className="st-agreed-input"
                          inputMode="decimal"
                          placeholder={
                            pricingMode === "percent"
                              ? "e.g. 10"
                              : pricingMode === "fixed"
                                ? `Max < ${officialTotal.toFixed(2)}`
                                : officialTotal.toFixed(2)
                          }
                          value={pricingValue}
                          onChange={(e) =>
                            setPricingValue(
                              e.target.value.replace(/[^0-9.,]/g, "")
                            )
                          }
                          required
                        />
                      </label>
                      {pricingMode === "percent" && (
                        <div
                          className="st-chip-group"
                          aria-label="Quick discount presets"
                        >
                          {PERCENT_PRESETS.map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              className={`st-chip${String(pct) === pricingValue ? " active" : ""}`}
                              onClick={() => setPricingValue(String(pct))}
                            >
                              {pct}% Off
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="st-agreed-col">
                      <label className="st-checkout-field">
                        <span>Agreement Reference *</span>
                        <input
                          type="text"
                          className="st-agreed-input"
                          placeholder="e.g. Boss Call, Viber / Chat"
                          value={agreedNote}
                          onChange={(e) => setAgreedNote(e.target.value)}
                          required
                        />
                      </label>
                      <div
                        className="st-chip-group"
                        aria-label="Quick agreement references"
                      >
                        {AGREEMENT_REF_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            className={`st-chip${agreedNote === preset ? " active" : ""}`}
                            onClick={() => setAgreedNote(preset)}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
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
                  {paymentMethods.map((opt) => (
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

            <p className="st-checkout-quote-note">
              {useAgreedPrice
                ? "Orders with a requested price override will be submitted as Pending Price Approval for Sales review."
                : "Need a bulk or negotiated corporate rate? Check 'Use agreed price / discount' above or contact Sales."}
            </p>

            <div className="st-checkout-form__foot">
              <div>
                <span>Total Payment</span>
                <div className="st-checkout-total-wrap">
                  {useAgreedPrice &&
                    hasNumericPricing &&
                    finalTotal !== officialTotal && (
                      <span className="st-total-strike">
                        {formatPhp(officialTotal)}
                      </span>
                    )}
                  <strong>{formatPhp(finalTotal)}</strong>
                </div>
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
