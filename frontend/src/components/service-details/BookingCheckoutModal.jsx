import { createPortal } from "react-dom";
import {
  Banknote,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { formatPaiseToInr } from "../../services/bookingService";
import "./BookingCheckoutModal.css";

const QUICK_SLOTS = ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00"];

function getUpcomingDates(count = 7) {
  const days = [];
  const base = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const day = d.toLocaleDateString("en-IN", { weekday: "short" });
    const num = d.getDate();
    days.push({ iso, day, num });
  }
  return days;
}

export default function BookingCheckoutModal({
  service,
  serviceImage,
  bookingOffering,
  selectedVariants,
  setSelectedVariants,
  scheduledDate,
  setScheduledDate,
  scheduledTime,
  setScheduledTime,
  savedAddresses,
  selectedAddressId,
  setSelectedAddressId,
  inlineAddress,
  setInlineAddress,
  customerNotes,
  setCustomerNotes,
  bookingBusy,
  bookingError,
  bookingSuccess,
  paymentBusy,
  paymentError,
  paymentResult,
  onSubmitBooking,
  onRazorpayCheckout,
  onCodSelection,
  onClose,
  onViewBookings,
}) {
  if (!bookingOffering) return null;

  const step = paymentResult ? 3 : bookingSuccess ? 2 : 1;
  const upcomingDates = getUpcomingDates(7);
  const variantList =
    bookingOffering.selectedVariants?.length > 0
      ? bookingOffering.selectedVariants
      : service.variants || [];

  const baseRateText =
    service.pricingType === "quotation"
      ? "Quotation-based"
      : service.basePrice != null
      ? formatPaiseToInr(Math.round(Number(service.basePrice) * 100))
      : "Standard Rate";

  const providerName =
    bookingOffering.provider?.businessName ||
    bookingOffering.provider?.user?.fullName ||
    "Verified Professional";

  return createPortal(
    <div className="sd-chk-backdrop" role="dialog" aria-modal="true" aria-label="Book Service">
      <div className="sd-chk-modal">
        <div className="sd-chk-head">
          <div className="sd-chk-head-left">
            {serviceImage && <img src={serviceImage} alt={service.name} className="sd-chk-thumb" />}
            <div>
              <h2 className="sd-chk-title">Book {service.name}</h2>
              <div className="sd-chk-sub">
                {selectedVariants.length > 0 ? selectedVariants.join(", ") : service.category}
              </div>
            </div>
          </div>
          <button type="button" className="sd-chk-close" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="sd-chk-steps">
          <div className={`sd-chk-step ${step === 1 ? "active" : step > 1 ? "done" : ""}`}>
            <span className="sd-chk-step-num">{step > 1 ? "✓" : "1"}</span>
            <span>Booking Details</span>
          </div>
          <div className={`sd-chk-step ${step === 2 ? "active" : step > 2 ? "done" : ""}`}>
            <span className="sd-chk-step-num">{step > 2 ? "✓" : "2"}</span>
            <span>Payment</span>
          </div>
          <div className={`sd-chk-step ${step === 3 ? "active" : ""}`}>
            <span className="sd-chk-step-num">3</span>
            <span>Confirmation</span>
          </div>
        </div>

        {step === 3 && (
          <div className="sd-chk-body">
            <div style={{ textAlign: "center", padding: "12px 0 18px" }}>
              <CheckCircle2 size={46} color="#16a34a" style={{ margin: "0 auto 10px" }} />
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#111111" }}>
                Booking Confirmed!
              </h3>
              <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "#52525b" }}>
                Reference ID: <strong>{bookingSuccess.bookingCode}</strong>
              </p>
            </div>
            <div className="sd-chk-card" style={{ display: "grid", gap: 8, fontSize: 13.5 }}>
              <div className="sd-chk-summary-row">
                <span>Service</span>
                <strong>{service.name}</strong>
              </div>
              <div className="sd-chk-summary-row">
                <span>Provider</span>
                <strong>{providerName}</strong>
              </div>
              <div className="sd-chk-summary-row">
                <span>Date & Time</span>
                <strong>
                  {bookingSuccess.scheduledDate} at {bookingSuccess.scheduledTime}
                </strong>
              </div>
              <div className="sd-chk-summary-row">
                <span>Payment Method</span>
                <strong>{paymentResult.method}</strong>
              </div>
              <div className="sd-chk-summary-row">
                <span>Payment Status</span>
                <strong>{paymentResult.status}</strong>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}>
              <button type="button" className="sd-btn-yellow" onClick={onViewBookings}>
                View My Bookings
              </button>
              <button type="button" className="adash-btn-secondary" onClick={onClose}>
                Return to Service
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="sd-chk-body" style={{ display: "grid", gap: 14 }}>
            <div className="auth-banner auth-banner-success" role="status">
              <span>
                Booking <strong>{bookingSuccess.bookingCode}</strong> created! Choose your payment method.
              </span>
            </div>
            {paymentError && (
              <div className="auth-banner auth-banner-error" role="alert">
                <span>{paymentError}</span>
              </div>
            )}
            {bookingSuccess.priceSnapshot?.pricingType === "fixed" &&
            Number(bookingSuccess.priceSnapshot?.totalAmountPaise) > 0 ? (
              <>
                <div style={{ fontSize: 14, color: "#111111" }}>
                  Total Payable:{" "}
                  <strong style={{ fontSize: 18 }}>
                    {formatPaiseToInr(bookingSuccess.priceSnapshot.totalAmountPaise)}
                  </strong>
                </div>
                <button
                  type="button"
                  className="sd-chk-pay-card"
                  disabled={paymentBusy}
                  onClick={onRazorpayCheckout}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <CreditCard size={22} color="#111111" />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14.5, color: "#111111" }}>
                        Pay Online – Razorpay
                      </div>
                      <div style={{ fontSize: 12.5, color: "#52525b" }}>
                        UPI, Cards, NetBanking & Wallets
                      </div>
                    </div>
                  </div>
                  <strong style={{ fontSize: 13 }}>
                    {paymentBusy ? "Opening..." : "Pay Now →"}
                  </strong>
                </button>
                <button
                  type="button"
                  className="sd-chk-pay-card"
                  disabled={paymentBusy}
                  onClick={onCodSelection}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <Banknote size={22} color="#111111" />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14.5, color: "#111111" }}>
                        Cash After Service – COD
                      </div>
                      <div style={{ fontSize: 12.5, color: "#52525b" }}>
                        Pay the service provider in cash after your service is completed.
                      </div>
                    </div>
                  </div>
                  <strong style={{ fontSize: 13 }}>Select COD →</strong>
                </button>
              </>
            ) : (
              <div className="sd-chk-card" style={{ fontSize: 13.5, color: "#52525b" }}>
                This is a quotation-based booking. You can track it in My Bookings.
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
              <button type="button" className="adash-btn-secondary" onClick={onViewBookings}>
                View in My Bookings
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <form
            onSubmit={onSubmitBooking}
            style={{ display: "flex", flexDirection: "column", overflow: "hidden", flex: "1 1 auto" }}
          >
            <div className="sd-chk-body">
              {bookingError && (
                <div className="auth-banner auth-banner-error" role="alert" style={{ marginBottom: 14 }}>
                  <span>{bookingError}</span>
                </div>
              )}
              <div className="sd-chk-grid">
                <div className="sd-chk-col">
                  <div className="sd-chk-provider">
                    <div className="sd-chk-provider-avatar">{providerName.charAt(0).toUpperCase()}</div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 14.5 }}>
                        <span>{providerName}</span>
                        <ShieldCheck size={15} color="#16a34a" />
                      </div>
                      <div style={{ fontSize: 12.5, color: "#52525b", marginTop: 2 }}>
                        {bookingOffering.provider?.experienceYears ?? 0} yrs experience
                        {Array.isArray(bookingOffering.provider?.serviceAreas) &&
                        bookingOffering.provider.serviceAreas.length > 0
                          ? ` • ${bookingOffering.provider.serviceAreas.slice(0, 2).join(", ")}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  {variantList.length > 0 && (
                    <div className="sd-chk-card">
                      <h3 className="sd-chk-section-title">Select Service Options</h3>
                      <div className="sd-chk-options">
                        {variantList.map((v) => {
                          const selected = selectedVariants.includes(v);
                          return (
                            <button
                              key={v}
                              type="button"
                              className={`sd-chk-option ${selected ? "selected" : ""}`}
                              onClick={() =>
                                setSelectedVariants((prev) =>
                                  selected ? prev.filter((x) => x !== v) : [...prev, v]
                                )
                              }
                            >
                              <span>{v}</span>
                              {selected && <Check size={15} color="#ca8a04" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="sd-chk-card">
                    <h3 className="sd-chk-section-title">Select Date & Time</h3>
                    <div className="sd-chk-dates" style={{ marginBottom: 10 }}>
                      {upcomingDates.map((d) => (
                        <button
                          key={d.iso}
                          type="button"
                          className={`sd-chk-date-pill ${scheduledDate === d.iso ? "selected" : ""}`}
                          onClick={() => setScheduledDate(d.iso)}
                        >
                          <span>{d.day}</span>
                          <strong>{d.num}</strong>
                        </button>
                      ))}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <Calendar size={15} color="#52525b" />
                      <input
                        type="date"
                        className="sd-chk-input"
                        required
                        min={new Date().toISOString().slice(0, 10)}
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                      />
                    </div>
                    <div className="sd-chk-times">
                      {QUICK_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className={`sd-chk-time-pill ${scheduledTime === slot ? "selected" : ""}`}
                          onClick={() => setScheduledTime(slot)}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sd-chk-card">
                    <h3 className="sd-chk-section-title">
                      <MapPin size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                      Where should we provide the service?
                    </h3>
                    {savedAddresses.length > 0 && (
                      <select
                        className="sd-chk-select"
                        style={{ marginBottom: 10 }}
                        value={selectedAddressId}
                        onChange={(e) => setSelectedAddressId(e.target.value)}
                      >
                        {savedAddresses.map((addr) => (
                          <option key={addr._id} value={addr._id}>
                            {addr.label || "Address"}: {addr.houseNumber}, {addr.street}, {addr.city} - {addr.pincode}
                          </option>
                        ))}
                        <option value="new">+ Enter a different address</option>
                      </select>
                    )}
                    {(savedAddresses.length === 0 || selectedAddressId === "new") && (
                      <div className="sd-chk-addr-grid">
                        <input
                          className="sd-chk-input"
                          placeholder="House / Flat No *"
                          required
                          value={inlineAddress.houseNumber}
                          onChange={(e) => setInlineAddress((p) => ({ ...p, houseNumber: e.target.value }))}
                        />
                        <input
                          className="sd-chk-input"
                          placeholder="Street / Locality *"
                          required
                          value={inlineAddress.street}
                          onChange={(e) => setInlineAddress((p) => ({ ...p, street: e.target.value }))}
                        />
                        <input
                          className="sd-chk-input"
                          placeholder="City *"
                          required
                          value={inlineAddress.city}
                          onChange={(e) => setInlineAddress((p) => ({ ...p, city: e.target.value }))}
                        />
                        <input
                          className="sd-chk-input"
                          placeholder="State *"
                          required
                          value={inlineAddress.state}
                          onChange={(e) => setInlineAddress((p) => ({ ...p, state: e.target.value }))}
                        />
                        <input
                          className="sd-chk-input"
                          placeholder="6-digit PIN *"
                          required
                          pattern="\d{6}"
                          value={inlineAddress.pincode}
                          onChange={(e) => setInlineAddress((p) => ({ ...p, pincode: e.target.value }))}
                        />
                        <input
                          className="sd-chk-input"
                          placeholder="Landmark (optional)"
                          value={inlineAddress.landmark}
                          onChange={(e) => setInlineAddress((p) => ({ ...p, landmark: e.target.value }))}
                        />
                      </div>
                    )}
                  </div>

                  <div className="sd-chk-card">
                    <h3 className="sd-chk-section-title">Anything we should know?</h3>
                    <textarea
                      className="sd-chk-textarea"
                      rows={2}
                      maxLength={500}
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      placeholder="Gate code, parking instructions, or specific issue details..."
                    />
                  </div>
                </div>

                <aside className="sd-chk-summary">
                  <h3 className="sd-chk-section-title" style={{ marginBottom: 4 }}>
                    Booking Summary
                  </h3>
                  <div className="sd-chk-summary-row">
                    <span>Service</span>
                    <strong>{service.name}</strong>
                  </div>
                  <div className="sd-chk-summary-row">
                    <span>Provider</span>
                    <strong>{providerName}</strong>
                  </div>
                  <div className="sd-chk-summary-row">
                    <span>Date & Time</span>
                    <strong>
                      {scheduledDate || "—"} {scheduledTime || ""}
                    </strong>
                  </div>
                  {selectedVariants.length > 0 && (
                    <div className="sd-chk-summary-row">
                      <span>Options</span>
                      <strong>{selectedVariants.join(", ")}</strong>
                    </div>
                  )}
                  <div className="sd-chk-summary-total">
                    <span>Standard Rate</span>
                    <span>{baseRateText}</span>
                  </div>
                </aside>
              </div>
            </div>

            <div className="sd-chk-foot">
              <button type="button" className="adash-btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="sd-btn-yellow" disabled={bookingBusy}>
                {bookingBusy ? "Creating Booking..." : "Continue to Payment →"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
