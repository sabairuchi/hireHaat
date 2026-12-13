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
import { useAuth } from "../../context/AuthContext";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminFetchCustomers,
  adminUpdateCustomerStatus,
} from "../../services/adminCustomerService";
import CustomerDetailsModal from "./CustomerDetailsModal";

const PAGE_SIZE = 10;

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function statusClass(status) {
  if (status === "active") return "published";
  if (status === "suspended") return "pending";
  return "hidden";
}

const STATUS_ACTION_META = {
  active: {
    title: "Activate Customer Account",
    verb: "Activate",
    description:
      "This customer will regain access to sign in and use their HireHaat account.",
    btnClass: "adash-btn-yellow",
  },
  suspended: {
    title: "Suspend Customer Account",
    verb: "Suspend",
    description:
      "This customer's active refresh sessions will be revoked and they will be blocked from signing in until reactivated.",
    btnClass: "adash-btn-secondary",
  },
  deactivated: {
    title: "Deactivate Customer Account",
    verb: "Deactivate",
    description:
      "This customer's account will be deactivated and all active sessions will be invalidated.",
    btnClass: "adash-btn-danger",
  },
};

export default function CustomersManager() {
  const { user } = useAuth();
  const currentAdminId = user?._id || user?.id || null;

  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    suspended: 0,
    deactivated: 0,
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
  const [statusFilter, setStatusFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [page, setPage] = useState(1);

  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { customer, nextStatus }
  const [busyId, setBusyId] = useState(null);

  const loadCustomers = useCallback(async () => {
    try {
      const data = await adminFetchCustomers({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        sort: sortOrder,
        page,
        limit: PAGE_SIZE,
      });
      setCustomers(Array.isArray(data?.items) ? data.items : []);
      if (data?.summary) setSummary(data.summary);
      if (data?.pagination) setPagination(data.pagination);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to fetch registered customers."),
      });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sortOrder, page]);

  useEffect(() => {
    let active = true;
    adminFetchCustomers({
      search: search.trim() || undefined,
      status: statusFilter || undefined,
      sort: sortOrder,
      page,
      limit: PAGE_SIZE,
    })
      .then((data) => {
        if (!active) return;
        setCustomers(Array.isArray(data?.items) ? data.items : []);
        if (data?.summary) setSummary(data.summary);
        if (data?.pagination) setPagination(data.pagination);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to fetch registered customers."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter, sortOrder, page]);

  const handleConfirmStatusChange = async () => {
    if (!confirmAction || busyId) return;
    const { customer, nextStatus } = confirmAction;

    if (currentAdminId && String(customer._id) === String(currentAdminId)) {
      setConfirmAction(null);
      setFeedback({
        type: "error",
        text: "You cannot modify your own admin account from Customer Management.",
      });
      return;
    }

    setBusyId(customer._id);
    setFeedback({ type: "", text: "" });
    try {
      await adminUpdateCustomerStatus(customer._id, nextStatus);
      setConfirmAction(null);
      if (viewingCustomer && String(viewingCustomer._id) === String(customer._id)) {
        setViewingCustomer((prev) =>
          prev ? { ...prev, accountStatus: nextStatus } : null
        );
      }
      setFeedback({
        type: "success",
        text: `Updated ${customer.fullName}'s account status to ${nextStatus}.`,
      });
      await loadCustomers();
    } catch (error) {
      setConfirmAction(null);
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update customer account status."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const actionMeta = confirmAction
    ? STATUS_ACTION_META[confirmAction.nextStatus]
    : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Customer Management</h1>
          <p className="adash-subtitle">
            View registered HireHaat customers, inspect account details, and manage account status.
          </p>
        </div>
      </div>

      {/* Overview Cards */}
      <div
        className="adash-summary-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}
      >
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Customers</div>
          <div className="adash-summary-value">{summary.total}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Active Customers</div>
          <div className="adash-summary-value">{summary.active}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Suspended Customers</div>
          <div className="adash-summary-value">{summary.suspended}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Deactivated Customers</div>
          <div className="adash-summary-value">{summary.deactivated}</div>
        </div>
      </div>

      {/* Feedback Banner */}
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
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <div className="adash-toolbar">
        <input
          type="text"
          placeholder="Search customers by name, email, or phone..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Search customers"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by account status"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="deactivated">Deactivated</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value);
            setPage(1);
          }}
          aria-label="Sort by registration date"
        >
          <option value="newest">Newest Registered</option>
          <option value="oldest">Oldest Registered</option>
        </select>
      </div>

      {/* Customer Directory Table */}
      <div className="adash-table-card">
        <div className="adash-table-scroll">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Registration Date</th>
                <th>Account Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    Loading registered customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                    No customers match the current search or status filters.
                  </td>
                </tr>
              ) : (
                customers.map((customer) => {
                  const isSelf =
                    currentAdminId &&
                    String(customer._id) === String(currentAdminId);
                  return (
                    <tr key={customer._id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          {customer.profilePhoto ? (
                            <img
                              src={customer.profilePhoto}
                              alt={customer.fullName}
                              className="adash-avatar"
                            />
                          ) : (
                            <div
                              className="adash-avatar"
                              style={{ background: "#fef9c3", borderColor: "#fde047" }}
                            >
                              {getInitials(customer.fullName)}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700, color: "#111111" }}>
                              {customer.fullName}
                            </div>
                            <div style={{ fontSize: 12, color: "#71717a" }}>
                              {Array.isArray(customer.addresses) && customer.addresses.length > 0
                                ? `${customer.addresses.length} saved address${customer.addresses.length > 1 ? "es" : ""}`
                                : "No saved addresses"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: "#3f3f46" }}>{customer.email}</td>
                      <td style={{ color: "#3f3f46", whiteSpace: "nowrap" }}>{customer.phone}</td>
                      <td style={{ color: "#52525b", whiteSpace: "nowrap" }}>
                        {formatDate(customer.createdAt)}
                      </td>
                      <td>
                        <span className={`adash-status ${statusClass(customer.accountStatus)}`}>
                          {customer.accountStatus}
                        </span>
                      </td>
                      <td>
                        <div className="adash-actions-cell">
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            onClick={() => setViewingCustomer(customer)}
                          >
                            <Eye size={14} />
                            <span>Details</span>
                          </button>

                          {!isSelf && customer.accountStatus !== "active" && (
                            <button
                              type="button"
                              className="adash-btn-secondary"
                              disabled={busyId === customer._id}
                              onClick={() =>
                                setConfirmAction({ customer, nextStatus: "active" })
                              }
                            >
                              <UserCheck size={14} />
                              <span>Activate</span>
                            </button>
                          )}

                          {!isSelf && customer.accountStatus !== "suspended" && (
                            <button
                              type="button"
                              className="adash-btn-secondary"
                              disabled={busyId === customer._id}
                              onClick={() =>
                                setConfirmAction({ customer, nextStatus: "suspended" })
                              }
                            >
                              <ShieldAlert size={14} />
                              <span>Suspend</span>
                            </button>
                          )}

                          {!isSelf && customer.accountStatus !== "deactivated" && (
                            <button
                              type="button"
                              className="adash-btn-danger"
                              disabled={busyId === customer._id}
                              onClick={() =>
                                setConfirmAction({ customer, nextStatus: "deactivated" })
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

        {/* Pagination Footer */}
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
            Showing {customers.length} of {pagination.total} customer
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
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111111" }}>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              className="adash-btn-secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
            >
              <span>Next</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Customer Details Modal */}
      {viewingCustomer && (
        <CustomerDetailsModal
          customer={viewingCustomer}
          currentAdminId={currentAdminId}
          onClose={() => setViewingCustomer(null)}
          onRequestStatusChange={(customer, nextStatus) =>
            setConfirmAction({ customer, nextStatus })
          }
        />
      )}

      {/* Confirmation Dialog */}
      {confirmAction && actionMeta && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true" aria-label={actionMeta.title}>
          <div className="adash-modal" style={{ maxWidth: 460 }}>
            <div className="adash-modal-head">
              <h2>{actionMeta.title}</h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setConfirmAction(null)}
                aria-label="Close confirmation dialog"
              >
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body">
              <p style={{ margin: "0 0 10px", fontSize: 14, color: "#111111", lineHeight: 1.5 }}>
                Are you sure you want to <strong>{actionMeta.verb.toLowerCase()}</strong>{" "}
                <strong>{confirmAction.customer.fullName}</strong> (
                {confirmAction.customer.email})?
              </p>
              <p style={{ margin: 0, fontSize: 13, color: "#52525b", lineHeight: 1.5 }}>
                {actionMeta.description}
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
                className={actionMeta.btnClass}
                disabled={busyId === confirmAction.customer._id}
                onClick={handleConfirmStatusChange}
              >
                {busyId === confirmAction.customer._id
                  ? "Updating..."
                  : `Confirm ${actionMeta.verb}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
