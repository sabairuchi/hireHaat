import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminFetchProviders,
  adminUpdateProviderAccountStatus,
} from "../../services/adminProviderService";
import { adminFetchCategories } from "../../services/catalogueService";

const PAGE_SIZE = 10;

function statusBadgeClass(status) {
  if (status === "active" || status === "approved" || status === "available") {
    return "published";
  }
  if (status === "suspended" || status === "pending") {
    return "pending";
  }
  return "hidden";
}

export default function ProvidersManager() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    suspended: 0,
    approved: 0,
    pending: 0,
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
  const [verificationStatus, setVerificationStatus] = useState("");
  const [accountStatus, setAccountStatus] = useState("");
  const [availabilityStatus, setAvailabilityStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);

  const [viewingProvider, setViewingProvider] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadProviders = useCallback(async () => {
    try {
      const data = await adminFetchProviders({
        search: search.trim() || undefined,
        verificationStatus: verificationStatus || undefined,
        accountStatus: accountStatus || undefined,
        availabilityStatus: availabilityStatus || undefined,
        category: categoryId || undefined,
        page,
        limit: PAGE_SIZE,
      });
      setItems(Array.isArray(data?.items) ? data.items : []);
      if (data?.summary) setSummary(data.summary);
      if (data?.pagination) setPagination(data.pagination);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to fetch registered providers."),
      });
    } finally {
      setLoading(false);
    }
  }, [search, verificationStatus, accountStatus, availabilityStatus, categoryId, page]);

  useEffect(() => {
    let active = true;
    adminFetchCategories({ status: "active" })
      .then((data) => {
        if (!active) return;
        setCategories(Array.isArray(data?.items) ? data.items : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    adminFetchProviders({
      search: search.trim() || undefined,
      verificationStatus: verificationStatus || undefined,
      accountStatus: accountStatus || undefined,
      availabilityStatus: availabilityStatus || undefined,
      category: categoryId || undefined,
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
          text: extractApiErrorMessage(error, "Unable to fetch registered providers."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, verificationStatus, accountStatus, availabilityStatus, categoryId, page]);

  const handleConfirmStatus = async () => {
    if (!confirmAction || busyId) return;
    const { provider, nextStatus } = confirmAction;
    const userId = provider?.user?._id;
    if (!userId) return;

    setBusyId(provider._id);
    setFeedback({ type: "", text: "" });
    try {
      await adminUpdateProviderAccountStatus(userId, nextStatus);
      setConfirmAction(null);
      setFeedback({
        type: "success",
        text: `Updated ${provider.user?.fullName || provider.businessName}'s account status to ${nextStatus}.`,
      });
      await loadProviders();
    } catch (error) {
      setConfirmAction(null);
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update provider account status."),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Provider Management</h1>
          <p className="adash-subtitle">
            Manage registered marketplace providers, service associations, availability, and account status.
          </p>
        </div>
      </div>

      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Providers</div>
          <div className="adash-summary-value">{summary.total}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Active Accounts</div>
          <div className="adash-summary-value">{summary.active}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Suspended Accounts</div>
          <div className="adash-summary-value">{summary.suspended}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Approved Verification</div>
          <div className="adash-summary-value">{summary.approved}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Pending Verification</div>
          <div className="adash-summary-value">{summary.pending}</div>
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
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="adash-toolbar">
        <input
          type="text"
          placeholder="Search by provider name, email, phone, business, or area..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Search providers"
        />
        <select
          value={verificationStatus}
          onChange={(e) => {
            setVerificationStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by verification status"
        >
          <option value="">All Verifications</option>
          <option value="draft">Draft</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={accountStatus}
          onChange={(e) => {
            setAccountStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by account status"
        >
          <option value="">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="deactivated">Deactivated</option>
        </select>
        <select
          value={availabilityStatus}
          onChange={(e) => {
            setAvailabilityStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by availability"
        >
          <option value="">All Availability</option>
          <option value="available">Available</option>
          <option value="unavailable">Unavailable</option>
        </select>
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="adash-table-card">
        <div className="adash-table-scroll">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Business &amp; Services</th>
                <th>Verification</th>
                <th>Availability</th>
                <th>Account Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    Loading registered providers...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    No providers match the current filters.
                  </td>
                </tr>
              ) : (
                items.map((pro) => {
                  const accStatus = pro.user?.accountStatus || "active";
                  const svcNames = Array.isArray(pro.services)
                    ? pro.services.map((s) => s.name).filter(Boolean)
                    : [];
                  return (
                    <tr key={pro._id}>
                      <td>
                        <div style={{ fontWeight: 700, color: "#111111" }}>
                          {pro.user?.fullName || "—"}
                        </div>
                        <div style={{ fontSize: 12, color: "#71717a" }}>
                          {pro.user?.email} • {pro.user?.phone}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {pro.businessName || "No business title"}
                        </div>
                        <div style={{ fontSize: 12, color: "#71717a" }}>
                          {svcNames.length > 0 ? svcNames.join(", ") : "No services linked"}
                        </div>
                      </td>
                      <td>
                        <span className={`adash-status ${statusBadgeClass(pro.verificationStatus)}`}>
                          {pro.verificationStatus}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`adash-status ${statusBadgeClass(
                            pro.availabilityStatus || "available"
                          )}`}
                        >
                          {pro.availabilityStatus || "available"}
                        </span>
                      </td>
                      <td>
                        <span className={`adash-status ${statusBadgeClass(accStatus)}`}>
                          {accStatus}
                        </span>
                      </td>
                      <td>
                        <div className="adash-actions-cell">
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            onClick={() => setViewingProvider(pro)}
                          >
                            <Eye size={14} />
                            <span>Details</span>
                          </button>
                          {accStatus !== "active" && (
                            <button
                              type="button"
                              className="adash-btn-secondary"
                              disabled={busyId === pro._id}
                              onClick={() =>
                                setConfirmAction({ provider: pro, nextStatus: "active" })
                              }
                            >
                              <UserCheck size={14} />
                              <span>Activate</span>
                            </button>
                          )}
                          {accStatus !== "suspended" && (
                            <button
                              type="button"
                              className="adash-btn-secondary"
                              disabled={busyId === pro._id}
                              onClick={() =>
                                setConfirmAction({ provider: pro, nextStatus: "suspended" })
                              }
                            >
                              <ShieldAlert size={14} />
                              <span>Suspend</span>
                            </button>
                          )}
                          {accStatus !== "deactivated" && (
                            <button
                              type="button"
                              className="adash-btn-danger"
                              disabled={busyId === pro._id}
                              onClick={() =>
                                setConfirmAction({ provider: pro, nextStatus: "deactivated" })
                              }
                            >
                              <UserX size={14} />
                              <span>Deactivate</span>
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
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <span style={{ fontSize: 13, color: "#52525b" }}>
            Showing {items.length} of {pagination.total} provider
            {pagination.total === 1 ? "" : "s"}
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

      {/* Provider Details Modal */}
      {viewingProvider && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 640 }}>
            <div className="adash-modal-head">
              <h2>{viewingProvider.user?.fullName || "Provider Details"}</h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setViewingProvider(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Email</span>
                  <span className="cd-detail-value">{viewingProvider.user?.email || "—"}</span>
                </div>
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Phone</span>
                  <span className="cd-detail-value">{viewingProvider.user?.phone || "—"}</span>
                </div>
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Business Title</span>
                  <span className="cd-detail-value">{viewingProvider.businessName || "—"}</span>
                </div>
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Experience</span>
                  <span className="cd-detail-value">{viewingProvider.experienceYears ?? 0} yrs</span>
                </div>
              </div>
              <div className="cd-detail-item">
                <span className="cd-detail-label">Service Areas</span>
                <span className="cd-detail-value">
                  {Array.isArray(viewingProvider.serviceAreas) && viewingProvider.serviceAreas.length > 0
                    ? viewingProvider.serviceAreas.join(", ")
                    : "None"}
                </span>
              </div>
              <div className="cd-detail-item">
                <span className="cd-detail-label">Categories &amp; Services</span>
                <span className="cd-detail-value">
                  {Array.isArray(viewingProvider.services) && viewingProvider.services.length > 0
                    ? viewingProvider.services.map((s) => s.name).join(", ")
                    : "No services selected"}
                </span>
              </div>
              <div className="cd-detail-item">
                <span className="cd-detail-label">Description</span>
                <span className="cd-detail-value" style={{ fontWeight: 500 }}>
                  {viewingProvider.description || "No description provided."}
                </span>
              </div>
            </div>
            <div className="adash-modal-foot">
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setViewingProvider(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 460 }}>
            <div className="adash-modal-head">
              <h2>Confirm Provider Account Update</h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setConfirmAction(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body">
              <p style={{ margin: 0, fontSize: 14, color: "#111111", lineHeight: 1.55 }}>
                Set account status for{" "}
                <strong>{confirmAction.provider.user?.fullName}</strong> to{" "}
                <strong>{confirmAction.nextStatus}</strong>?
              </p>
            </div>
            <div className="adash-modal-foot">
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adash-btn-yellow"
                disabled={busyId === confirmAction.provider._id}
                onClick={handleConfirmStatus}
              >
                {busyId === confirmAction.provider._id ? "Updating..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
