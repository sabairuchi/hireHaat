import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, RefreshCw, X } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { fetchAdminVerifications } from "../../services/adminVerificationService";
import ProviderVerificationDetailsModal from "./ProviderVerificationDetailsModal";

const PAGE_SIZE = 10;

export default function ProviderVerificationsManager() {
  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedProvider, setSelectedProvider] = useState(null);

  const refreshQueue = useCallback(async () => {
    try {
      const data = await fetchAdminVerifications({ status: statusFilter });
      setApplications(data.items);
      setSummary(data.summary);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(
          error,
          "Unable to load provider verification applications."
        ),
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    fetchAdminVerifications({ status: statusFilter })
      .then((data) => {
        if (!active) return;
        setApplications(data.items);
        setSummary(data.summary);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(
            error,
            "Unable to load provider verification applications."
          ),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = applications.filter((item) => {
      if (!q) return true;
      const name = (item.user?.fullName || "").toLowerCase();
      const email = (item.user?.email || "").toLowerCase();
      return name.includes(q) || email.includes(q);
    });

    list.sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return sortOrder === "oldest" ? timeA - timeB : timeB - timeA;
    });

    return list;
  }, [applications, search, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = filteredAndSorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <>
      <div className="adash-header-row">
        <div>
          <h1 className="adash-title">Provider Verification Management</h1>
          <p className="adash-subtitle">
            Review submitted Identity Proof and Address Proof documents for HireHaat
            service partners.
          </p>
        </div>

        <button
          type="button"
          className="adash-btn-secondary"
          onClick={() => refreshQueue()}
        >
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 4 Real-Data Summary Cards */}
      <div className="adash-stats-grid adash-stats-4">
        <div className="adash-stat-card">
          <div className="adash-stat-label">Total Registered Providers</div>
          <div className="adash-stat-num">{summary.total}</div>
        </div>
        <div className="adash-stat-card">
          <div className="adash-stat-label">Pending Verification</div>
          <div className="adash-stat-num">{summary.pending}</div>
        </div>
        <div className="adash-stat-card">
          <div className="adash-stat-label">Approved Providers</div>
          <div className="adash-stat-num">{summary.approved}</div>
        </div>
        <div className="adash-stat-card">
          <div className="adash-stat-label">Rejected Providers</div>
          <div className="adash-stat-num">{summary.rejected}</div>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`auth-banner ${
            feedback.type === "success" ? "auth-banner-success" : "auth-banner-error"
          }`}
          role="status"
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={17} />
          ) : (
            <AlertCircle size={17} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Search, Filter, Sort */}
      <div className="adash-toolbar">
        <input
          type="text"
          placeholder="Search by provider name or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Search provider applications"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by verification status"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="draft">Draft</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          aria-label="Sort by submission date"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>

        {(search || statusFilter) && (
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
              setPage(1);
            }}
          >
            <X size={14} />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Applications Table */}
      <div className="adash-table-card">
        <div className="adash-table-scroll">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Provider Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Location</th>
                <th>Submission Date</th>
                <th>Verification Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: 32 }}>
                    Loading provider verification applications...
                  </td>
                </tr>
              ) : pagedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: "center", padding: 32, color: "#6B7280" }}
                  >
                    No provider applications match your filters.
                  </td>
                </tr>
              ) : (
                pagedItems.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.user?.fullName || "—"}</strong>
                      {item.businessName && (
                        <div style={{ fontSize: 12, color: "#6B7280" }}>
                          {item.businessName}
                        </div>
                      )}
                    </td>
                    <td>{item.user?.email || "—"}</td>
                    <td>{item.user?.phone || "—"}</td>
                    <td>
                      {Array.isArray(item.serviceAreas) && item.serviceAreas.length > 0
                        ? item.serviceAreas.join(", ")
                        : "—"}
                    </td>
                    <td>
                      {item.updatedAt
                        ? new Date(item.updatedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </td>
                    <td>
                      <span className={`pdash-status-pill ${item.verificationStatus}`}>
                        {item.verificationStatus}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adash-btn-secondary"
                        onClick={() => setSelectedProvider(item)}
                      >
                        <Eye size={13} />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 10 }}>
          <button
            type="button"
            className="adash-btn-secondary"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span style={{ alignSelf: "center", fontSize: 13.5, fontWeight: 600 }}>
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            className="adash-btn-secondary"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      )}

      {selectedProvider && (
        <ProviderVerificationDetailsModal
          provider={selectedProvider}
          onClose={() => setSelectedProvider(null)}
          onReviewed={(msg) => {
            setSelectedProvider(null);
            setFeedback({ type: "success", text: msg });
            refreshQueue();
          }}
        />
      )}
    </>
  );
}
