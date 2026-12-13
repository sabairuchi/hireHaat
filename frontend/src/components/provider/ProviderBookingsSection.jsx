import { useEffect, useState } from "react";
import { AlertCircle, Calendar, CheckCircle2, Star, X } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  fetchProviderBookings,
  formatPaiseToInr,
  updateProviderBookingStatus,
} from "../../services/bookingService";
import { confirmCodCollection } from "../../services/paymentService";
import { getProviderMyReviews } from "../../services/reviewService";

export default function ProviderBookingsSection() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [reviewData, setReviewData] = useState({ reviews: [], summary: { averageRating: 0, totalReviews: 0 } });

  useEffect(() => {
    let active = true;
    getProviderMyReviews()
      .then((res) => {
        if (active) setReviewData(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmCod = async (booking) => {
    setFeedback({ type: "", text: "" });
    setBusyId(booking._id);
    try {
      await confirmCodCollection(booking._id, "Cash collected by provider after service completion.");
      setFeedback({ type: "success", text: `Cash collection confirmed for ${booking.bookingCode}.` });
      await reload();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to confirm cash collection."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const reload = async () => {
    try {
      const list = await fetchProviderBookings({ status: statusFilter || undefined });
      setBookings(Array.isArray(list) ? list : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load provider bookings."),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchProviderBookings({ status: statusFilter || undefined })
      .then((list) => {
        if (active) setBookings(Array.isArray(list) ? list : []);
      })
      .catch((error) => {
        if (active) {
          setFeedback({
            type: "error",
            text: extractApiErrorMessage(error, "Unable to load provider bookings."),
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

  const handleTransition = async (id, nextStatus, note = "") => {
    if (busyId) return;
    setBusyId(id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateProviderBookingStatus(id, nextStatus, note);
      setRejectTarget(null);
      setRejectReason("");
      setFeedback({ type: "success", text: res?.message || `Booking ${nextStatus}.` });
      await reload();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update booking status."),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="pdash-card" aria-label="Provider Bookings">
      <div className="pdash-card-header">
        <div>
          <h2 className="pdash-card-title">Assigned Bookings</h2>
          <p className="pdash-card-sub">
            Review incoming requests, accept or reject appointments, and track job progress.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter provider bookings"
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
        <div className={`pdash-alert ${feedback.type}`} role="status">
          {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <p style={{ color: "#71717a", fontSize: 14 }}>Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <p style={{ color: "#71717a", fontSize: 14 }}>No bookings assigned yet.</p>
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
                  padding: 14,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    {b.bookingCode} • {b.service?.name || "Service"}
                  </div>
                  <div style={{ fontSize: 13, color: "#52525b", marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Calendar size={13} />
                    <span>
                      {b.scheduledDate} at {b.scheduledTime}
                    </span>
                    <span>•</span>
                    <span>Customer: {b.customer?.fullName || "—"}</span>
                    <span>•</span>
                    <strong>{totalText}</strong>
                  </div>
                  <div style={{ fontSize: 12.5, color: "#71717a", marginTop: 4 }}>
                    Status: <strong style={{ textTransform: "capitalize" }}>{b.status}</strong>
                    {b.serviceAddress?.city ? ` • ${b.serviceAddress.city}` : ""}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {b.status === "pending" && (
                    <>
                      <button
                        type="button"
                        className="pdash-btn-yellow"
                        disabled={busyId === b._id}
                        onClick={() => handleTransition(b._id, "accepted")}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="pdash-btn-secondary"
                        disabled={busyId === b._id}
                        onClick={() => {
                          setRejectReason("");
                          setRejectTarget(b);
                        }}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {(b.status === "accepted" || b.status === "confirmed") && (
                    <button
                      type="button"
                      className="pdash-btn-yellow"
                      disabled={busyId === b._id}
                      onClick={() => handleTransition(b._id, "in_progress")}
                    >
                      Start Job
                    </button>
                  )}
                  {b.status === "in_progress" && (
                    <button
                      type="button"
                      className="pdash-btn-yellow"
                      disabled={busyId === b._id}
                      onClick={() => handleTransition(b._id, "completed")}
                    >
                      Mark Completed
                    </button>
                  )}
                  {b.paymentMethod === "cod" &&
                    b.status === "completed" &&
                    b.paymentStatus === "pending_collection" && (
                      <button
                        type="button"
                        className="pdash-btn-yellow"
                        disabled={busyId === b._id}
                        onClick={() => handleConfirmCod(b)}
                      >
                        Confirm Cash Collection ({formatPaiseToInr(b.priceSnapshot?.totalAmountPaise)})
                      </button>
                    )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {rejectTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 440 }}>
            <div className="adash-modal-head">
              <h2>Reject Booking {rejectTarget.bookingCode}</h2>
              <button type="button" className="adash-btn-secondary" onClick={() => setRejectTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body">
              <div className="adash-field">
                <label htmlFor="prov-reject-reason">Rejection Reason *</label>
                <textarea
                  id="prov-reject-reason"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Provide a reason for rejecting this request..."
                />
              </div>
            </div>
            <div className="adash-modal-foot">
              <button type="button" className="adash-btn-secondary" onClick={() => setRejectTarget(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="adash-btn-danger"
                disabled={busyId === rejectTarget._id || rejectReason.trim().length < 3}
                onClick={() => handleTransition(rejectTarget._id, "rejected", rejectReason.trim())}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
      {reviewData.summary?.totalReviews > 0 && (
        <div
          style={{
            marginTop: 24,
            border: "1px solid #e4e4e7",
            borderRadius: 12,
            padding: 16,
            background: "#fafafa",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Star size={18} fill="#facc15" color="#eab308" />
            <strong style={{ fontSize: 16 }}>
              {reviewData.summary.averageRating} / 5 ({reviewData.summary.totalReviews} approved reviews)
            </strong>
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            {reviewData.reviews.slice(0, 5).map((r) => (
              <div key={r._id} style={{ background: "#fff", padding: 10, borderRadius: 8, border: "1px solid #e4e4e7", fontSize: 13 }}>
                <div style={{ fontWeight: 700 }}>
                  {r.customer?.fullName || "Customer"} • {r.rating}★
                </div>
                <div style={{ color: "#3f3f46", marginTop: 2 }}>{r.comment}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
