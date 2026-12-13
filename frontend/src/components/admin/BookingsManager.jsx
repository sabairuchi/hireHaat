import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, X } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminFetchBookings,
  adminUpdateBookingStatus,
  formatPaiseToInr,
} from "../../services/bookingService";

const PAGE_SIZE = 12;

function statusClass(status) {
  if (status === "completed" || status === "confirmed" || status === "accepted") return "published";
  if (status === "pending" || status === "in_progress") return "pending";
  return "hidden";
}

export default function BookingsManager() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState(null);

  const reload = useCallback(async () => {
    try {
      const data = await adminFetchBookings({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setItems(Array.isArray(data?.items) ? data.items : []);
      if (data?.summary) setSummary(data.summary);
      if (data?.pagination) setPagination(data.pagination);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load bookings."),
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    let active = true;
    adminFetchBookings({
      search: search.trim() || undefined,
      status: statusFilter || undefined,
      page,
      limit: PAGE_SIZE,
    })
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data?.items) ? data.items : []);
        if (data?.summary) setSummary(data.summary);
        if (data?.pagination) setPagination(data.pagination);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to load bookings."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter, page]);

  const handleStatusUpdate = async (booking, nextStatus) => {
    if (busyId) return;
    setBusyId(booking._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminUpdateBookingStatus(booking._id, nextStatus);
      setFeedback({ type: "success", text: res?.message || `Booking ${nextStatus}.` });
      await reload();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update booking."),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Booking Management</h1>
          <p className="adash-subtitle">
            Monitor customer bookings, provider assignments, and appointment lifecycle transitions.
          </p>
        </div>
      </div>

      <div className="adash-summary-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Bookings</div>
          <div className="adash-summary-value">{summary.total}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Pending</div>
          <div className="adash-summary-value">{summary.pending}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Confirmed</div>
          <div className="adash-summary-value">{summary.confirmed}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">In Progress</div>
          <div className="adash-summary-value">{summary.in_progress}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Completed</div>
          <div className="adash-summary-value">{summary.completed}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Cancelled</div>
          <div className="adash-summary-value">{summary.cancelled}</div>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`auth-banner ${feedback.type === "error" ? "auth-banner-error" : "auth-banner-success"}`}
          role="status"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            {feedback.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
            <span>{feedback.text}</span>
          </span>
          <button type="button" onClick={() => setFeedback({ type: "", text: "" })} style={{ background: "transparent", border: "none", cursor: "pointer" }}>
            <X size={15} />
          </button>
        </div>
      )}

      <div className="adash-toolbar">
        <input
          type="text"
          placeholder="Search by Booking ID (e.g. BK-...)..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Search bookings"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by booking status"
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

      <div className="adash-table-card">
        <div className="adash-table-scroll">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Service</th>
                <th>Provider</th>
                <th>Slot</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    Loading bookings...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    No bookings found.
                  </td>
                </tr>
              ) : (
                items.map((b) => {
                  const amountText =
                    b.priceSnapshot?.pricingType === "quotation"
                      ? "Quotation"
                      : formatPaiseToInr(b.priceSnapshot?.totalAmountPaise) || "—";
                  return (
                    <tr key={b._id}>
                      <td style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{b.bookingCode}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.customer?.fullName || "—"}</div>
                        <div style={{ fontSize: 12, color: "#71717a" }}>{b.customer?.phone}</div>
                      </td>
                      <td>{b.service?.name || "—"}</td>
                      <td>{b.provider?.businessName || b.provider?.user?.fullName || "—"}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {b.scheduledDate} {b.scheduledTime}
                      </td>
                      <td>{amountText}</td>
                      <td>
                        <span className={`adash-status ${statusClass(b.status)}`}>{b.status}</span>
                      </td>
                      <td>
                        <div className="adash-actions-cell">
                          {b.status === "accepted" && (
                            <button
                              type="button"
                              className="adash-btn-yellow"
                              style={{ padding: "6px 10px", fontSize: 12.5 }}
                              disabled={busyId === b._id}
                              onClick={() => handleStatusUpdate(b, "confirmed")}
                            >
                              Confirm
                            </button>
                          )}
                          {!["completed", "cancelled", "rejected"].includes(b.status) && (
                            <button
                              type="button"
                              className="adash-btn-danger"
                              disabled={busyId === b._id}
                              onClick={() => handleStatusUpdate(b, "cancelled")}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            borderTop: "1px solid #f1f5f9",
            background: "#fafafa",
          }}
        >
          <span style={{ fontSize: 13, color: "#52525b" }}>
            Showing {items.length} of {pagination.total} bookings
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="adash-btn-secondary"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={15} />
              <span>Previous</span>
            </button>
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              className="adash-btn-secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            >
              <span>Next</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
