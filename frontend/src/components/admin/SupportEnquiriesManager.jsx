import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Mail,
  Phone,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminFetchEnquiries,
  adminFetchEnquiryById,
  adminUpdateEnquiry,
} from "../../services/adminExpansionService";

const ENQUIRY_TYPES = [
  "Customer Support",
  "Become a Service Partner",
  "General Enquiry",
  "Technical Support",
];

const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const PAGE_SIZE = 12;

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusBadgeClass(status) {
  if (status === "resolved") return "published";
  if (status === "in_progress" || status === "new") return "pending";
  return "hidden";
}

function formatStatusLabel(status) {
  if (status === "in_progress") return "In Progress";
  if (status === "new") return "New";
  if (status === "resolved") return "Resolved";
  if (status === "closed") return "Closed";
  return status || "—";
}

export default function SupportEnquiriesManager() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    new: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [search, setSearch] = useState("");
  const [enquiryType, setEnquiryType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [modalStatus, setModalStatus] = useState("new");
  const [modalNotes, setModalNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadEnquiries = useCallback(async () => {
    try {
      const data = await adminFetchEnquiries({
        search: search.trim() || undefined,
        enquiryType: enquiryType || undefined,
        status: statusFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setItems(Array.isArray(data?.items) ? data.items : []);
      if (data?.summary) setSummary(data.summary);
      if (data?.pagination) setPagination(data.pagination);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load support enquiries."),
      });
    } finally {
      setLoading(false);
    }
  }, [search, enquiryType, statusFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    let active = true;
    adminFetchEnquiries({
      search: search.trim() || undefined,
      enquiryType: enquiryType || undefined,
      status: statusFilter || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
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
          text: extractApiErrorMessage(error, "Unable to load support enquiries."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, enquiryType, statusFilter, dateFrom, dateTo, page]);

  const handleOpenEnquiry = async (item) => {
    setSelectedEnquiry(item);
    setModalStatus(item.status || "new");
    setModalNotes(item.adminNotes || "");
    try {
      const fresh = await adminFetchEnquiryById(item._id);
      if (fresh) {
        setSelectedEnquiry(fresh);
        setModalStatus(fresh.status || "new");
        setModalNotes(fresh.adminNotes || "");
      }
    } catch {
      // Keep initial row data if background refresh fails
    }
  };

  const handleSaveEnquiry = async (e) => {
    e.preventDefault();
    if (!selectedEnquiry || saving) return;
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminUpdateEnquiry(selectedEnquiry._id, {
        status: modalStatus,
        adminNotes: modalNotes,
      });
      if (res?.data) {
        setSelectedEnquiry(res.data);
      }
      setFeedback({
        type: "success",
        text: res?.message || "Enquiry updated successfully.",
      });
      await loadEnquiries();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update enquiry."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (item, nextStatus) => {
    if (saving) return;
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      await adminUpdateEnquiry(item._id, { status: nextStatus });
      setFeedback({
        type: "success",
        text: `Marked ${item.enquiryCode} as ${formatStatusLabel(nextStatus)}.`,
      });
      await loadEnquiries();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update enquiry status."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Support &amp; Enquiries</h1>
          <p className="adash-subtitle">
            Review Contact Us submissions, track resolution status, and record internal admin notes.
          </p>
        </div>
      </div>

      {/* Overview Cards */}
      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Enquiries</div>
          <div className="adash-summary-value">{summary.total}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">New</div>
          <div className="adash-summary-value">{summary.new}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">In Progress</div>
          <div className="adash-summary-value">{summary.in_progress}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Resolved</div>
          <div className="adash-summary-value">{summary.resolved}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Closed</div>
          <div className="adash-summary-value">{summary.closed}</div>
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
            {feedback.type === "error" ? (
              <AlertCircle size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            style={{ background: "transparent", border: "none", cursor: "pointer", color: "inherit" }}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="adash-toolbar">
        <input
          type="text"
          placeholder="Search by enquiry ID, name, email, or subject..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Search enquiries"
        />
        <select
          value={enquiryType}
          onChange={(e) => {
            setEnquiryType(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by enquiry type"
        >
          <option value="">All Enquiry Types</option>
          {ENQUIRY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by enquiry status"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label="From submission date"
          style={{ flex: "0 0 auto", minWidth: 145 }}
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          aria-label="To submission date"
          style={{ flex: "0 0 auto", minWidth: 145 }}
        />
      </div>

      {/* Enquiry Directory */}
      <div className="adash-table-card">
        <div className="adash-table-scroll">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Enquiry ID</th>
                <th>Name</th>
                <th>Contact</th>
                <th>Type</th>
                <th>Subject</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    Loading support enquiries...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    No enquiries found for the selected filters.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id}>
                    <td style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{item.enquiryCode}</td>
                    <td style={{ fontWeight: 600 }}>{item.fullName}</td>
                    <td>
                      <div style={{ fontSize: 13 }}>{item.email}</div>
                      {item.phone && (
                        <div style={{ fontSize: 12, color: "#71717a" }}>{item.phone}</div>
                      )}
                    </td>
                    <td>{item.enquiryType}</td>
                    <td style={{ maxWidth: 240, color: "#3f3f46" }}>{item.subject}</td>
                    <td style={{ whiteSpace: "nowrap", color: "#52525b" }}>
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td>
                      <span className={`adash-status ${statusBadgeClass(item.status)}`}>
                        {formatStatusLabel(item.status)}
                      </span>
                    </td>
                    <td>
                      <div className="adash-actions-cell">
                        <button
                          type="button"
                          className="adash-btn-secondary"
                          onClick={() => handleOpenEnquiry(item)}
                        >
                          <Eye size={14} />
                          <span>Open</span>
                        </button>
                        {item.status === "new" && (
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            disabled={saving}
                            onClick={() => handleQuickStatus(item, "in_progress")}
                          >
                            <span>Start</span>
                          </button>
                        )}
                        {(item.status === "new" || item.status === "in_progress") && (
                          <button
                            type="button"
                            className="adash-btn-yellow"
                            style={{ padding: "7px 11px", fontSize: 12.5 }}
                            disabled={saving}
                            onClick={() => handleQuickStatus(item, "resolved")}
                          >
                            <span>Resolve</span>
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

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            borderTop: "1px solid #f1f5f9",
            background: "#fafafa",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <span style={{ fontSize: 13, color: "#52525b" }}>
            Showing {items.length} of {pagination.total} enquiries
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

      {/* Enquiry Details & Notes Modal */}
      {selectedEnquiry && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 680 }}>
            <div className="adash-modal-head">
              <div>
                <h2 style={{ margin: 0 }}>{selectedEnquiry.enquiryCode}</h2>
                <span style={{ fontSize: 12.5, color: "#71717a" }}>
                  {selectedEnquiry.enquiryType} • Submitted{" "}
                  {formatDateTime(selectedEnquiry.createdAt)}
                </span>
              </div>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setSelectedEnquiry(null)}
                aria-label="Close enquiry modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEnquiry}>
              <div
                className="adash-modal-body"
                style={{ display: "flex", flexDirection: "column", gap: 16 }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                    gap: 12,
                  }}
                >
                  <div className="cd-detail-item">
                    <span className="cd-detail-label">Sender Name</span>
                    <span className="cd-detail-value">{selectedEnquiry.fullName}</span>
                  </div>
                  <div className="cd-detail-item">
                    <span className="cd-detail-label">
                      <Mail size={12} style={{ marginRight: 4 }} />
                      Email
                    </span>
                    <span className="cd-detail-value" style={{ wordBreak: "break-word" }}>
                      {selectedEnquiry.email}
                    </span>
                  </div>
                  <div className="cd-detail-item">
                    <span className="cd-detail-label">
                      <Phone size={12} style={{ marginRight: 4 }} />
                      Phone
                    </span>
                    <span className="cd-detail-value">{selectedEnquiry.phone || "Not provided"}</span>
                  </div>
                </div>

                <div className="cd-detail-item">
                  <span className="cd-detail-label">Subject</span>
                  <span className="cd-detail-value">{selectedEnquiry.subject}</span>
                </div>

                <div className="cd-detail-item">
                  <span className="cd-detail-label">Message</span>
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: 14,
                      color: "#18181b",
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {selectedEnquiry.message}
                  </p>
                </div>

                <div className="adash-form-grid">
                  <div className="adash-field">
                    <label htmlFor="enq-status">Enquiry Status</label>
                    <select
                      id="enq-status"
                      value={modalStatus}
                      onChange={(e) => setModalStatus(e.target.value)}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="adash-field full">
                    <label htmlFor="enq-notes">
                      Internal Admin Notes (Never visible to customers)
                    </label>
                    <textarea
                      id="enq-notes"
                      rows={3}
                      value={modalNotes}
                      onChange={(e) => setModalNotes(e.target.value)}
                      placeholder="Record follow-up actions, assignee notes, or resolution details..."
                      maxLength={2000}
                    />
                  </div>
                </div>

                {Array.isArray(selectedEnquiry.statusHistory) &&
                  selectedEnquiry.statusHistory.length > 0 && (
                    <div>
                      <span
                        className="cd-detail-label"
                        style={{ display: "inline-flex", alignItems: "center", gap: 5, marginBottom: 8 }}
                      >
                        <Clock size={12} /> Status History
                      </span>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {selectedEnquiry.statusHistory.map((entry, idx) => (
                          <div
                            key={idx}
                            style={{
                              fontSize: 12.5,
                              color: "#52525b",
                              padding: "6px 10px",
                              borderRadius: 8,
                              background: "#fafafa",
                              border: "1px solid #f1f5f9",
                            }}
                          >
                            <strong>{formatStatusLabel(entry.status)}</strong> •{" "}
                            {formatDateTime(entry.changedAt)}
                            {entry.changedBy?.fullName
                              ? ` by ${entry.changedBy.fullName}`
                              : ""}
                            {entry.note ? ` — ${entry.note}` : ""}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              <div className="adash-modal-foot">
                <button
                  type="button"
                  className="adash-btn-secondary"
                  onClick={() => setSelectedEnquiry(null)}
                >
                  Close
                </button>
                <button type="submit" className="adash-btn-yellow" disabled={saving}>
                  {saving ? "Saving..." : "Update Enquiry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
