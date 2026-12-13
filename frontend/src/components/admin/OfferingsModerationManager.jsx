import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, ShieldAlert, X } from "lucide-react";
import apiClient, { extractApiErrorMessage } from "../../services/apiClient";

function badgeClass(status) {
  if (status === "approved") return "published";
  if (status === "pending") return "pending";
  return "hidden";
}

export default function OfferingsModerationManager() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
  });
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const loadOfferings = useCallback(async () => {
    try {
      const res = await apiClient.get("/admin/offerings", {
        params: { approvalStatus: statusFilter || undefined },
      });
      const data = res.data?.data || {};
      setItems(Array.isArray(data.items) ? data.items : []);
      if (data.summary) setSummary(data.summary);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load provider offerings."),
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    apiClient
      .get("/admin/offerings", {
        params: { approvalStatus: statusFilter || undefined },
      })
      .then((res) => {
        if (!active) return;
        const data = res.data?.data || {};
        setItems(Array.isArray(data.items) ? data.items : []);
        if (data.summary) setSummary(data.summary);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to load provider offerings."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const submitReview = async (id, approvalStatus, rejectionReason = "") => {
    if (busy) return;
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await apiClient.patch(`/admin/offerings/${id}/review`, {
        approvalStatus,
        rejectionReason,
      });
      setReviewTarget(null);
      setReason("");
      setFeedback({
        type: "success",
        text: res.data?.message || `Offering ${approvalStatus}.`,
      });
      await loadOfferings();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to review offering."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Service Offerings Moderation</h1>
          <p className="adash-subtitle">
            Approve, reject, or suspend provider-submitted service offerings.
          </p>
        </div>
      </div>

      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Offerings</div>
          <div className="adash-summary-value">{summary.total}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Pending</div>
          <div className="adash-summary-value">{summary.pending}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Approved</div>
          <div className="adash-summary-value">{summary.approved}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Rejected</div>
          <div className="adash-summary-value">{summary.rejected}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Suspended</div>
          <div className="adash-summary-value">{summary.suspended}</div>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`auth-banner ${
            feedback.type === "error" ? "auth-banner-error" : "auth-banner-success"
          }`}
          role="status"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            {feedback.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            style={{ background: "transparent", border: "none", cursor: "pointer", color: "inherit" }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="adash-toolbar">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter offerings by approval status"
        >
          <option value="">All Approval Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <div className="adash-table-card">
        <div className="adash-table-scroll">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Service &amp; Category</th>
                <th>Description</th>
                <th>Approval</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    Loading offerings...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    No provider offerings found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>
                        {item.provider?.user?.fullName || "—"}
                      </div>
                      <div style={{ fontSize: 12, color: "#71717a" }}>
                        {item.provider?.businessName || item.provider?.user?.email}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.service?.name || "—"}</div>
                      <div style={{ fontSize: 12, color: "#71717a" }}>
                        {item.category?.name || "—"}
                      </div>
                    </td>
                    <td style={{ maxWidth: 280, color: "#52525b" }}>
                      {item.description || "—"}
                    </td>
                    <td>
                      <span className={`adash-status ${badgeClass(item.approvalStatus)}`}>
                        {item.approvalStatus}
                      </span>
                    </td>
                    <td>
                      <div className="adash-actions-cell">
                        {item.approvalStatus !== "approved" && (
                          <button
                            type="button"
                            className="adash-btn-yellow"
                            style={{ padding: "7px 11px", fontSize: 12.5 }}
                            disabled={busy}
                            onClick={() => submitReview(item._id, "approved")}
                          >
                            Approve
                          </button>
                        )}
                        {item.approvalStatus !== "rejected" && (
                          <button
                            type="button"
                            className="adash-btn-danger"
                            disabled={busy}
                            onClick={() => {
                              setReason("");
                              setReviewTarget({ item, nextStatus: "rejected" });
                            }}
                          >
                            Reject
                          </button>
                        )}
                        {item.approvalStatus === "approved" && (
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            disabled={busy}
                            onClick={() => {
                              setReason("");
                              setReviewTarget({ item, nextStatus: "suspended" });
                            }}
                          >
                            <ShieldAlert size={14} />
                            <span>Suspend</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {reviewTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 460 }}>
            <div className="adash-modal-head">
              <h2>
                {reviewTarget.nextStatus === "rejected" ? "Reject" : "Suspend"} Offering
              </h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setReviewTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body">
              <div className="adash-field">
                <label htmlFor="mod-reason">Reason (required) *</label>
                <textarea
                  id="mod-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide a clear reason for the provider..."
                />
              </div>
            </div>
            <div className="adash-modal-foot">
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setReviewTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adash-btn-danger"
                disabled={busy || reason.trim().length < 3}
                onClick={() =>
                  submitReview(
                    reviewTarget.item._id,
                    reviewTarget.nextStatus,
                    reason.trim()
                  )
                }
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
