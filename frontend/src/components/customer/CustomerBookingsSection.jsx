import { useEffect, useState } from "react";
import { AlertCircle, Banknote, Calendar, CheckCircle2, CreditCard, Star, X, XCircle } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  cancelCustomerBooking,
  fetchMyBookings,
  formatPaiseToInr,
} from "../../services/bookingService";
import {
  createPaymentOrder,
  getMyPayments,
  selectCodPayment,
  verifyRazorpayPayment,
} from "../../services/paymentService";
import { getMyReviews, submitCustomerReview } from "../../services/reviewService";
import { loadRazorpayScript } from "../../utils/loadRazorpay";

export default function CustomerBookingsSection() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [payingId, setPayingId] = useState(null);
  const [payments, setPayments] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [paymentModalBooking, setPaymentModalBooking] = useState(null);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      await submitCustomerReview({
        bookingId: reviewTarget._id,
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      setFeedback({ type: "success", text: "Review submitted! It is pending admin approval." });
      setReviewTarget(null);
      setReviewRating(5);
      setReviewTitle("");
      setReviewComment("");
      await reload();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to submit review."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSelectCod = async (booking) => {
    setFeedback({ type: "", text: "" });
    setPayingId(booking._id);
    try {
      await selectCodPayment(booking._id);
      setFeedback({
        type: "success",
        text: `Cash on Delivery selected for ${booking.bookingCode}. Pay the service provider in cash after your service is completed.`,
      });
      await reload();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to select Cash on Delivery."),
      });
    } finally {
      setPayingId(null);
    }
  };

  const handlePayNow = async (booking) => {
    setFeedback({ type: "", text: "" });
    setPayingId(booking._id);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setFeedback({ type: "error", text: "Unable to load Razorpay Checkout. Please check your connection." });
        return;
      }

      const order = await createPaymentOrder(booking._id);
      const rzp = new window.Razorpay({
        key: order.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amountPaise,
        currency: order.currency || "INR",
        name: "HireHaat",
        description: `Booking ${order.bookingCode}`,
        order_id: order.orderId,
        handler: async (response) => {
          try {
            await verifyRazorpayPayment({
              bookingId: booking._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setFeedback({ type: "success", text: `Payment verified for booking ${order.bookingCode}.` });
            await reload();
          } catch (err) {
            setFeedback({
              type: "error",
              text: extractApiErrorMessage(err, "Payment verification failed."),
            });
          }
        },
        modal: {
          ondismiss: () => {
            setPayingId(null);
          },
        },
        theme: { color: "#facc15" },
      });

      rzp.on("payment.failed", (resp) => {
        setFeedback({
          type: "error",
          text: resp?.error?.description || "Payment failed. You can retry payment.",
        });
      });

      rzp.open();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to initiate payment."),
      });
    } finally {
      setPayingId(null);
    }
  };

  const reload = async () => {
    try {
      const [list, myPays, myRevs] = await Promise.all([
        fetchMyBookings({ status: statusFilter || undefined }),
        getMyPayments().catch(() => []),
        getMyReviews().catch(() => []),
      ]);
      setBookings(Array.isArray(list) ? list : []);
      setPayments(Array.isArray(myPays) ? myPays : []);
      setMyReviews(Array.isArray(myRevs) ? myRevs : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load your bookings."),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchMyBookings({ status: statusFilter || undefined }),
      getMyPayments().catch(() => []),
      getMyReviews().catch(() => []),
    ])
      .then(([list, myPays, myRevs]) => {
        if (active) {
          setBookings(Array.isArray(list) ? list : []);
          setPayments(Array.isArray(myPays) ? myPays : []);
          setMyReviews(Array.isArray(myRevs) ? myRevs : []);
        }
      })
      .catch((error) => {
        if (active) {
          setFeedback({
            type: "error",
            text: extractApiErrorMessage(error, "Unable to load your bookings."),
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const handleCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget || busy || reason.trim().length < 3) return;
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await cancelCustomerBooking(cancelTarget._id, reason.trim());
      setCancelTarget(null);
      setReason("");
      setFeedback({ type: "success", text: res?.message || "Booking cancelled." });
      await reload();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to cancel booking."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="cd-card" aria-label="My Bookings">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>My Bookings</h2>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#52525b" }}>
            Track your service requests, scheduled slots, and locked INR pricing.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter bookings by status"
          style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #d4d4d8", fontSize: 13.5 }}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="confirmed">Confirmed</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {feedback.text && (
        <div className={`auth-banner ${feedback.type === "error" ? "auth-banner-error" : "auth-banner-success"}`} role="status" style={{ marginBottom: 14 }}>
          {feedback.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <p style={{ color: "#71717a", fontSize: 14 }}>Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <p style={{ color: "#71717a", fontSize: 14 }}>No bookings found.</p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {bookings.map((b) => {
            const totalText =
              b.priceSnapshot?.pricingType === "quotation"
                ? "Quotation-based"
                : formatPaiseToInr(b.priceSnapshot?.totalAmountPaise) || "—";
            return (
              <article
                key={b._id}
                style={{
                  border: "1px solid #e4e4e7",
                  borderRadius: 12,
                  padding: 16,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {b.bookingCode} • {b.service?.name || "Service"}
                  </div>
                  <div style={{ fontSize: 13, color: "#52525b", marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Calendar size={13} />
                    <span>
                      {b.scheduledDate} at {b.scheduledTime}
                    </span>
                    <span>•</span>
                    <span>
                      Provider: {b.provider?.businessName || b.provider?.user?.fullName || "—"}
                    </span>
                    <span>•</span>
                    <strong>{totalText}</strong>
                  </div>
                  <div style={{ fontSize: 12.5, color: "#71717a", marginTop: 4 }}>
                    Status: <strong style={{ textTransform: "capitalize" }}>{b.status}</strong>
                    {b.paymentMethod && (
                      <>
                        {" • "}
                        Method:{" "}
                        <strong>
                          {b.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}
                        </strong>
                      </>
                    )}
                    {" • "}
                    Payment:{" "}
                    <strong style={{ textTransform: "capitalize" }}>
                      {(b.paymentStatus || "unpaid").replace("_", " ")}
                    </strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {b.priceSnapshot?.pricingType === "fixed" &&
                    Number(b.priceSnapshot?.totalAmountPaise) > 0 &&
                    b.paymentMethod !== "cod" &&
                    ["unpaid", "failed", "pending"].includes(b.paymentStatus || "unpaid") &&
                    !["cancelled", "rejected", "completed"].includes(b.status) && (
                      <button
                        type="button"
                        className="sd-btn-yellow"
                        disabled={payingId === b._id}
                        onClick={() => setPaymentModalBooking(b)}
                      >
                        <CreditCard size={14} />
                        <span>
                          {payingId === b._id
                            ? "Opening..."
                            : b.paymentStatus === "failed"
                            ? "Retry Payment"
                            : b.status === "pending" && (b.paymentStatus || "unpaid") === "unpaid"
                            ? "Proceed to Payment"
                            : "Pay Now"}
                        </span>
                      </button>
                    )}

                  {["pending", "accepted", "confirmed"].includes(b.status) && (
                    <button
                      type="button"
                      className="adash-btn-secondary"
                      onClick={() => {
                        setReason("");
                        setCancelTarget(b);
                      }}
                    >
                      <XCircle size={14} />
                      <span>Cancel</span>
                    </button>
                  )}

                  {b.status === "completed" &&
                    (() => {
                      const existingRev = myReviews.find(
                        (r) => String(r.booking?._id || r.booking) === String(b._id)
                      );
                      if (existingRev) {
                        return (
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              padding: "4px 10px",
                              borderRadius: 999,
                              background:
                                existingRev.status === "approved"
                                  ? "#dcfce7"
                                  : existingRev.status === "rejected"
                                  ? "#fee2e2"
                                  : "#fef9c3",
                              color:
                                existingRev.status === "approved"
                                  ? "#166534"
                                  : existingRev.status === "rejected"
                                  ? "#991b1b"
                                  : "#854d0e",
                            }}
                          >
                            Review: {existingRev.rating}★ ({existingRev.status.replace("_", " ")})
                          </span>
                        );
                      }
                      return (
                        <button
                          type="button"
                          className="sd-btn-yellow"
                          onClick={() => {
                            setReviewRating(5);
                            setReviewTitle("");
                            setReviewComment("");
                            setReviewTarget(b);
                          }}
                        >
                          <Star size={14} />
                          <span>Write a Review</span>
                        </button>
                      );
                    })()}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {payments.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 800 }}>Payment History</h3>
          <div style={{ display: "grid", gap: 10 }}>
            {payments.map((p) => (
              <div
                key={p._id}
                style={{
                  border: "1px solid #e4e4e7",
                  borderRadius: 12,
                  padding: "12px 14px",
                  background: "#fafafa",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  fontSize: 13,
                }}
              >
                <div>
                  <strong>{p.booking?.bookingCode || "Booking"}</strong> •{" "}
                  <span>{p.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}</span>
                  {p.razorpayPaymentId && (
                    <span style={{ color: "#71717a", marginLeft: 6, fontFamily: "monospace", fontSize: 12 }}>
                      ({p.razorpayPaymentId})
                    </span>
                  )}
                  <div style={{ fontSize: 12, color: "#71717a", marginTop: 2 }}>
                    {p.createdAt ? new Date(p.createdAt).toLocaleString("en-IN") : ""}
                    {p.refund?.status ? ` • Refund: ${p.refund.status}` : ""}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong>{formatPaiseToInr(p.amountPaise)}</strong>
                  <div style={{ fontSize: 12, textTransform: "capitalize", color: "#52525b" }}>
                    {(p.status || "").replace("_", " ")}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {paymentModalBooking && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true" aria-label="Proceed to Payment">
          <div className="adash-modal" style={{ maxWidth: 460 }}>
            <div className="adash-modal-head">
              <h2>Proceed to Payment</h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setPaymentModalBooking(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body" style={{ display: "grid", gap: 12 }}>
              <div style={{ fontSize: 13.5, color: "#3f3f46" }}>
                <div><strong>Booking:</strong> {paymentModalBooking.bookingCode}</div>
                <div><strong>Service:</strong> {paymentModalBooking.service?.name || "Service"}</div>
                <div>
                  <strong>Schedule:</strong> {paymentModalBooking.scheduledDate} at{" "}
                  {paymentModalBooking.scheduledTime}
                </div>
                <div style={{ marginTop: 6, fontSize: 15 }}>
                  <strong>Payable Amount:</strong>{" "}
                  {formatPaiseToInr(paymentModalBooking.priceSnapshot?.totalAmountPaise)}
                </div>
              </div>
              <button
                type="button"
                className="sd-btn-yellow"
                disabled={payingId === paymentModalBooking._id}
                onClick={async () => {
                  const target = paymentModalBooking;
                  setPaymentModalBooking(null);
                  await handlePayNow(target);
                }}
              >
                <CreditCard size={15} />
                <span>Pay Online – Razorpay</span>
              </button>
              <button
                type="button"
                className="adash-btn-secondary"
                disabled={payingId === paymentModalBooking._id}
                onClick={async () => {
                  const target = paymentModalBooking;
                  setPaymentModalBooking(null);
                  await handleSelectCod(target);
                }}
              >
                <Banknote size={15} />
                <span>Cash After Service – COD</span>
              </button>
              <p style={{ margin: 0, fontSize: 12, color: "#71717a" }}>
                Pay the service provider in cash after your service is completed.
              </p>
            </div>
          </div>
        </div>
      )}

      {reviewTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 460 }}>
            <div className="adash-modal-head">
              <h2>Review {reviewTarget.service?.name || reviewTarget.bookingCode}</h2>
              <button type="button" className="adash-btn-secondary" onClick={() => setReviewTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="adash-modal-body" style={{ display: "grid", gap: 12 }}>
                <div className="adash-field">
                  <label>Rating *</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        style={{
                          background: "transparent",
                          border: "none",
                          cursor: "pointer",
                          padding: 2,
                        }}
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          size={24}
                          fill={star <= reviewRating ? "#facc15" : "none"}
                          color={star <= reviewRating ? "#eab308" : "#a1a1aa"}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="adash-field">
                  <label htmlFor="cust-review-title">Title (optional)</label>
                  <input
                    id="cust-review-title"
                    type="text"
                    maxLength={120}
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Quick summary of your experience"
                  />
                </div>
                <div className="adash-field">
                  <label htmlFor="cust-review-comment">Your Review *</label>
                  <textarea
                    id="cust-review-comment"
                    rows={3}
                    required
                    minLength={5}
                    maxLength={1000}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your experience with this service..."
                  />
                </div>
              </div>
              <div className="adash-modal-foot">
                <button type="button" className="adash-btn-secondary" onClick={() => setReviewTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="sd-btn-yellow" disabled={busy}>
                  {busy ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {cancelTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 440 }}>
            <div className="adash-modal-head">
              <h2>Cancel Booking {cancelTarget.bookingCode}</h2>
              <button type="button" className="adash-btn-secondary" onClick={() => setCancelTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCancel}>
              <div className="adash-modal-body">
                <div className="adash-field">
                  <label htmlFor="cust-cancel-reason">Cancellation Reason *</label>
                  <textarea
                    id="cust-cancel-reason"
                    rows={3}
                    required
                    minLength={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Why are you cancelling this booking?"
                  />
                </div>
              </div>
              <div className="adash-modal-foot">
                <button type="button" className="adash-btn-secondary" onClick={() => setCancelTarget(null)}>
                  Keep Booking
                </button>
                <button type="submit" className="adash-btn-danger" disabled={busy || reason.trim().length < 3}>
                  {busy ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
