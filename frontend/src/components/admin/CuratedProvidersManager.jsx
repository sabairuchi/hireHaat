import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { SERVICE_CATEGORIES } from "../../data/allServicesData";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminDeleteCuratedProvider,
  adminFetchCuratedProviders,
  adminToggleCuratedVisibility,
  resolveCuratedImageUrl,
} from "../../services/curatedProviderService";
import CuratedProviderFormModal from "./CuratedProviderFormModal";

export default function CuratedProvidersManager() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ total: 0, published: 0, hidden: 0 });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [visibility, setVisibility] = useState("");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [viewingProvider, setViewingProvider] = useState(null);
  const [deletingProvider, setDeletingProvider] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadProviders = useCallback(async () => {
    try {
      const data = await adminFetchCuratedProviders({
        search: search.trim() || undefined,
        category: category || undefined,
        visibility: visibility || undefined,
      });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setSummary(data?.summary || { total: 0, published: 0, hidden: 0 });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to fetch curated providers."),
      });
    } finally {
      setLoading(false);
    }
  }, [search, category, visibility]);

  useEffect(() => {
    let active = true;
    adminFetchCuratedProviders({
      search: search.trim() || undefined,
      category: category || undefined,
      visibility: visibility || undefined,
    })
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data?.items) ? data.items : []);
        setSummary(data?.summary || { total: 0, published: 0, hidden: 0 });
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to fetch curated providers."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, visibility]);

  const handleToggleVisibility = async (provider) => {
    if (busyId) return;
    const nextVis =
      provider.visibility === "published" ? "hidden" : "published";
    setBusyId(provider._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminToggleCuratedVisibility(provider._id, nextVis);
      setFeedback({
        type: "success",
        text: res?.message || `Updated visibility to ${nextVis}.`,
      });
      await loadProviders();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update visibility."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProvider || busyId) return;
    setBusyId(deletingProvider._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminDeleteCuratedProvider(deletingProvider._id);
      setDeletingProvider(null);
      setFeedback({
        type: "success",
        text: res?.message || "Curated provider deleted.",
      });
      await loadProviders();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to delete provider."),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="adash-header-row">
        <div>
          <h1 className="adash-title">Curated Service Providers</h1>
          <p className="adash-subtitle">
            Manage curated profiles displayed on the public /professionals directory.
          </p>
        </div>

        <button
          type="button"
          className="adash-btn-yellow"
          onClick={() => {
            setEditingProvider(null);
            setFormModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>Add Curated Provider</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="adash-stats-grid">
        <div className="adash-stat-card">
          <div className="adash-stat-label">Total Curated Providers</div>
          <div className="adash-stat-num">{summary.total}</div>
        </div>
        <div className="adash-stat-card">
          <div className="adash-stat-label">Published Providers</div>
          <div className="adash-stat-num">{summary.published}</div>
        </div>
        <div className="adash-stat-card">
          <div className="adash-stat-label">Hidden Providers</div>
          <div className="adash-stat-num">{summary.hidden}</div>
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

      {/* Search & Filters */}
      <div className="adash-toolbar">
        <input
          type="text"
          placeholder="Search by provider name or profession..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search curated providers"
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {SERVICE_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.title}
            </option>
          ))}
        </select>

        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
          aria-label="Filter by visibility"
        >
          <option value="">All Visibility</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
        </select>

        {(search || category || visibility) && (
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={() => {
              setSearch("");
              setCategory("");
              setVisibility("");
            }}
          >
            <X size={14} />
            <span>Clear Filters</span>
          </button>
        )}
      </div>

      {/* Table */}
      <div className="adash-table-card">
        <div className="adash-table-scroll">
          <table className="adash-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Provider Name</th>
                <th>Profession</th>
                <th>Category</th>
                <th>Location</th>
                <th>Experience</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 32 }}>
                    Loading curated providers...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 32, color: "#6b7280" }}>
                    No curated providers match your filters.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const imgUrl = resolveCuratedImageUrl(item.profileImage);
                  return (
                    <tr key={item._id}>
                      <td>
                        {imgUrl ? (
                          <img src={imgUrl} alt={item.fullName} className="adash-avatar" />
                        ) : (
                          <span className="adash-avatar">
                            {item.fullName?.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </td>
                      <td>
                        <strong>{item.fullName}</strong>
                      </td>
                      <td>{item.profession}</td>
                      <td>{item.category}</td>
                      <td>{item.location || "—"}</td>
                      <td>
                        {item.experience !== null && item.experience !== undefined
                          ? `${item.experience} yrs`
                          : "—"}
                      </td>
                      <td>
                        <span className={`adash-status ${item.visibility}`}>
                          {item.visibility}
                        </span>
                      </td>
                      <td>
                        <div className="adash-actions-cell">
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            onClick={() => setViewingProvider(item)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            onClick={() => {
                              setEditingProvider(item);
                              setFormModalOpen(true);
                            }}
                          >
                            <Edit3 size={13} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="adash-btn-secondary"
                            disabled={busyId === item._id}
                            onClick={() => handleToggleVisibility(item)}
                          >
                            {item.visibility === "published" ? (
                              <>
                                <EyeOff size={13} />
                                <span>Hide</span>
                              </>
                            ) : (
                              <>
                                <Eye size={13} />
                                <span>Publish</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="adash-btn-danger"
                            disabled={busyId === item._id}
                            onClick={() => setDeletingProvider(item)}
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {formModalOpen && (
        <CuratedProviderFormModal
          editingProvider={editingProvider}
          onClose={() => {
            setFormModalOpen(false);
            setEditingProvider(null);
          }}
          onSaved={(msg) => {
            setFormModalOpen(false);
            setEditingProvider(null);
            setFeedback({ type: "success", text: msg });
            loadProviders();
          }}
        />
      )}

      {/* View Details Modal */}
      {viewingProvider && (
        <div
          className="adash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingProvider(null)}
        >
          <div className="adash-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adash-modal-head">
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                {viewingProvider.fullName}
              </h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setViewingProvider(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p>
              <strong>Profession:</strong> {viewingProvider.profession}
            </p>
            <p>
              <strong>Category:</strong> {viewingProvider.category}
            </p>
            <p>
              <strong>Services:</strong>{" "}
              {viewingProvider.services?.length
                ? viewingProvider.services.join(", ")
                : "None selected"}
            </p>
            <p>
              <strong>Experience:</strong>{" "}
              {viewingProvider.experience ?? "—"}
            </p>
            <p>
              <strong>Location:</strong> {viewingProvider.location || "—"}
            </p>
            <p>
              <strong>Visibility:</strong> {viewingProvider.visibility}
            </p>
            {viewingProvider.shortDescription && (
              <p>
                <strong>Short Description:</strong> {viewingProvider.shortDescription}
              </p>
            )}
            {viewingProvider.about && (
              <p>
                <strong>About:</strong> {viewingProvider.about}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingProvider && (
        <div
          className="adash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeletingProvider(null)}
        >
          <div
            className="adash-modal"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="adash-modal-head">
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                Delete Curated Provider?
              </h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setDeletingProvider(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 14, color: "#3f3f46", lineHeight: 1.6 }}>
              Deleting <strong>{deletingProvider.fullName}</strong> permanently removes
              this curated profile and its uploaded photo from the customer-facing
              directory (<code>/professionals</code>). You can hide the profile instead
              if you want to keep it saved.
            </p>
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="adash-btn-danger"
                disabled={busyId === deletingProvider._id}
                onClick={handleConfirmDelete}
              >
                {busyId === deletingProvider._id ? "Deleting..." : "Confirm Delete"}
              </button>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setDeletingProvider(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
