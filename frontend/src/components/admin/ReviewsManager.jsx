import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  approveAdminReview,
  deleteAdminReview,
  getAdminReviews,
  rejectAdminReview,
} from "../../services/reviewService";

const STATUS_BADGE = {
  pending: { bg: "#fef9c3", color: "#854d0e", label: "Pending" },
  approved: { bg: "#dcfce7", color: "#166534", label: "Approved" },
  rejected: { bg: "#fee2e2", color: "#991b1b", label: "Rejected" },
};

export default function ReviewsManager() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({});
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [viewTarget, setViewTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminReviews({
        status: statusFilter,
        search: search.trim() || undefined,
      });
      setReviews(res.reviews || []);
      setSummary(res.summary || {});
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load reviews."),
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    getAdminReviews({
      status: statusFilter,
      search: search.trim() || undefined,
    })
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews || []);
        setSummary(res.summary || {});
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to load reviews."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, search]);

  const handleApprove = async (review) => {
    setFeedback({ type: "", text: "" });
    setBusyId(review._id);
    try {
      await approveAdminReview(review._id);
      setFeedback({ type: "success", text: "Review approved and published." });
      await loadReviews();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to approve review."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    setBusyId(rejectTarget._id);
    try {
      await rejectAdminReview(rejectTarget._id, rejectReason.trim());
      setFeedback({ type: "success", text: "Review rejected." });
      setRejectTarget(null);
      setRejectReason("");
      await loadReviews();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to reject review."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (review) => {
    if (!window.confirm("Delete this review permanently?")) return;
    setBusyId(review._id);
    try {
      await deleteAdminReview(review._id);
      setFeedback({ type: "success", text: "Review deleted." });
      await loadReviews();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to delete review."),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="adash-section">
      <div className="adash-section-head">
        <div>
          <h1>Reviews & Ratings</h1>
          <p>Moderate customer reviews before they appear on public service and provider pages.</p>
        </div>
        <button type="button" className="adash-btn-secondary" onClick={loadReviews} disabled={loading}>
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="adash-stats-grid" style={{ marginBottom: 20 }}>
        <div className="adash-stat-card">
          <span>Total Reviews</span>
          <strong>{summary.totalReviews || 0}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Pending Moderation</span>
          <strong>{summary.pendingReviews || 0}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Approved</span>
          <strong>{summary.approvedReviews || 0}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Rejected</span>
          <strong>{summary.rejectedReviews || 0}</strong>
        </div>
        <div className="adash-stat-card">
          <span>Avg Approved Rating</span>
          <strong>{summary.averageApprovedRating ? `${summary.averageApprovedRating} ★` : "—"}</strong>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`auth-banner ${feedback.type === "error" ? "auth-banner-error" : "auth-banner-success"}`}
          role="status"
          style={{ marginBottom: 16 }}
        >
          {feedback.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="adash-toolbar" style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <div className="adash-search-box" style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: 8 }}>
          <Search size={15} />
          <input
            type="text"
            placeholder="Search by customer, provider, booking ID, or review..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: "100%", border: "none", outline: "none", background: "transparent" }}
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adash-select">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="adash-empty">Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="adash-empty">No reviews found.</div>
      ) : (
        <div className="adash-table-wrap">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Provider</th>
                <th>Service</th>
                <th>Booking</th>
                <th>Rating</th>
                <th>Review</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => {
                const badge = STATUS_BADGE[r.status] || STATUS_BADGE.pending;
                return (
                  <tr key={r._id}>
                    <td>{r.customer?.fullName || "—"}</td>
                    <td>{r.provider?.businessName || "—"}</td>
                    <td>{r.service?.name || "—"}</td>
                    <td>{r.booking?.bookingCode || "—"}</td>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 700 }}>
                        <Star size={14} fill="#facc15" color="#eab308" />
                        {r.rating}
                      </span>
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      {r.title && <div style={{ fontWeight: 700, fontSize: 12.5 }}>{r.title}</div>}
                      <div style={{ fontSize: 12, color: "#52525b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {r.comment}
                      </div>
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN") : "—"}
                    </td>
                    <td>
                      <span
                        style={{
                          background: badge.bg,
                          color: badge.color,
                          padding: "3px 8px",
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="adash-btn-secondary"
                          onClick={() => setViewTarget(r)}
                          title="View Full Review"
                        >
                          <Eye size={14} />
                        </button>
                        {r.status !== "approved" && (
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            disabled={busyId === r._id}
                            onClick={() => handleApprove(r)}
                            title="Approve"
                          >
                            <CheckCircle2 size={14} color="#166534" />
                          </button>
                        )}
                        {r.status !== "rejected" && (
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            disabled={busyId === r._id}
                            onClick={() => {
                              setRejectReason("");
                              setRejectTarget(r);
                            }}
                            title="Reject"
                          >
                            <XCircle size={14} color="#991b1b" />
                          </button>
                        )}
                        <button
                          type="button"
                          className="adash-btn-danger"
                          disabled={busyId === r._id}
                          onClick={() => handleDelete(r)}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {viewTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 480 }}>
            <div className="adash-modal-head">
              <h2>Review Details</h2>
              <button type="button" className="adash-btn-secondary" onClick={() => setViewTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body" style={{ display: "grid", gap: 8, fontSize: 13.5 }}>
              <div><strong>Customer:</strong> {viewTarget.customer?.fullName}</div>
              <div><strong>Provider:</strong> {viewTarget.provider?.businessName}</div>
              <div><strong>Service:</strong> {viewTarget.service?.name}</div>
              <div><strong>Booking:</strong> {viewTarget.booking?.bookingCode}</div>
              <div><strong>Rating:</strong> {viewTarget.rating} / 5</div>
              {viewTarget.title && <div><strong>Title:</strong> {viewTarget.title}</div>}
              <div><strong>Comment:</strong> {viewTarget.comment}</div>
              <div><strong>Status:</strong> {viewTarget.status}</div>
              {viewTarget.adminResponse && (
                <div><strong>Moderation Note:</strong> {viewTarget.adminResponse}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {rejectTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 440 }}>
            <div className="adash-modal-head">
              <h2>Reject Review</h2>
              <button type="button" className="adash-btn-secondary" onClick={() => setRejectTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="adash-modal-body">
                <div className="adash-field">
                  <label htmlFor="review-reject-reason">Rejection Reason *</label>
                  <textarea
                    id="review-reject-reason"
                    rows={3}
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Provide a reason for rejecting this review..."
                  />
                </div>
              </div>
              <div className="adash-modal-foot">
                <button type="button" className="adash-btn-secondary" onClick={() => setRejectTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="adash-btn-danger" disabled={busyId === rejectTarget._id}>
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
