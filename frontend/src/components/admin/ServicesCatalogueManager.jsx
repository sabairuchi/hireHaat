import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderTree,
  Layers,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminDeleteCategory,
  adminDeleteService,
  adminFetchCategories,
  adminFetchServices,
  adminToggleCategoryStatus,
  adminToggleServiceStatus,
  resolveCategoryFallbackImage,
  resolveServiceFallbackImage,
} from "../../services/catalogueService";
import CategoryFormModal from "./CategoryFormModal";
import ServiceFormModal from "./ServiceFormModal";

export default function ServicesCatalogueManager() {
  const [activeTab, setActiveTab] = useState("categories");
  const [summary, setSummary] = useState({
    totalCategories: 0,
    activeCategories: 0,
    totalServices: 0,
    activeServices: 0,
  });

  // Categories state
  const [categories, setCategories] = useState([]);
  const [allCategoriesList, setAllCategoriesList] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catSearch, setCatSearch] = useState("");
  const [catStatus, setCatStatus] = useState("");

  // Services state
  const [services, setServices] = useState([]);
  const [svcLoading, setSvcLoading] = useState(true);
  const [svcSearch, setSvcSearch] = useState("");
  const [svcCategory, setSvcCategory] = useState("");
  const [svcStatus, setSvcStatus] = useState("");

  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState(null);

  // Modals
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [svcModalOpen, setSvcModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: "category" | "service", item }
  const [deleteBlockedMsg, setDeleteBlockedMsg] = useState("");

  const loadCategories = useCallback(async () => {
    try {
      const [filteredData, allData] = await Promise.all([
        adminFetchCategories({
          search: catSearch.trim() || undefined,
          status: catStatus || undefined,
        }),
        adminFetchCategories({}),
      ]);
      setCategories(Array.isArray(filteredData?.items) ? filteredData.items : []);
      setAllCategoriesList(Array.isArray(allData?.items) ? allData.items : []);
      if (filteredData?.summary) setSummary(filteredData.summary);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to fetch service categories."),
      });
    } finally {
      setCatLoading(false);
    }
  }, [catSearch, catStatus]);

  const loadServices = useCallback(async () => {
    try {
      const data = await adminFetchServices({
        search: svcSearch.trim() || undefined,
        category: svcCategory || undefined,
        status: svcStatus || undefined,
      });
      setServices(Array.isArray(data?.items) ? data.items : []);
      if (data?.summary) setSummary(data.summary);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to fetch services."),
      });
    } finally {
      setSvcLoading(false);
    }
  }, [svcSearch, svcCategory, svcStatus]);

  useEffect(() => {
    let active = true;
    adminFetchCategories({
      search: catSearch.trim() || undefined,
      status: catStatus || undefined,
    })
      .then((filteredData) => {
        if (!active) return;
        const list = Array.isArray(filteredData?.items) ? filteredData.items : [];
        setCategories(list);
        if (!catSearch.trim() && !catStatus) {
          setAllCategoriesList(list);
        }
        if (filteredData?.summary) setSummary(filteredData.summary);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to fetch service categories."),
        });
      })
      .finally(() => {
        if (active) setCatLoading(false);
      });
    return () => {
      active = false;
    };
  }, [catSearch, catStatus]);

  useEffect(() => {
    let active = true;
    adminFetchServices({
      search: svcSearch.trim() || undefined,
      category: svcCategory || undefined,
      status: svcStatus || undefined,
    })
      .then((data) => {
        if (!active) return;
        setServices(Array.isArray(data?.items) ? data.items : []);
        if (data?.summary) setSummary(data.summary);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to fetch services."),
        });
      })
      .finally(() => {
        if (active) setSvcLoading(false);
      });
    return () => {
      active = false;
    };
  }, [svcSearch, svcCategory, svcStatus]);

  const refreshAll = async (successMessage = "") => {
    if (successMessage) {
      setFeedback({ type: "success", text: successMessage });
    }
    await Promise.all([loadCategories(), loadServices()]);
  };

  const handleToggleCategoryStatus = async (cat) => {
    if (busyId) return;
    setBusyId(cat._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminToggleCategoryStatus(cat._id, !cat.isActive);
      await refreshAll(res?.message || "Category status updated.");
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update category status."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleServiceStatus = async (svc) => {
    if (busyId) return;
    setBusyId(svc._id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await adminToggleServiceStatus(svc._id, !svc.isActive);
      await refreshAll(res?.message || "Service status updated.");
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update service status."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || busyId) return;
    setBusyId(deleteTarget.item._id);
    setDeleteBlockedMsg("");
    try {
      const res =
        deleteTarget.kind === "category"
          ? await adminDeleteCategory(deleteTarget.item._id)
          : await adminDeleteService(deleteTarget.item._id);
      setDeleteTarget(null);
      await refreshAll(res?.message || "Record deleted.");
    } catch (error) {
      const msg = extractApiErrorMessage(error, "Unable to delete record.");
      if (error?.response?.status === 409) {
        setDeleteBlockedMsg(msg);
      } else {
        setDeleteTarget(null);
        setFeedback({ type: "error", text: msg });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeactivateFromDeleteModal = async () => {
    if (!deleteTarget || busyId) return;
    const { kind, item } = deleteTarget;
    setBusyId(item._id);
    try {
      const res =
        kind === "category"
          ? await adminToggleCategoryStatus(item._id, false)
          : await adminToggleServiceStatus(item._id, false);
      setDeleteTarget(null);
      setDeleteBlockedMsg("");
      await refreshAll(res?.message || "Record deactivated.");
    } catch (error) {
      setDeleteBlockedMsg(extractApiErrorMessage(error, "Unable to deactivate record."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Manage Services</h1>
          <p className="adash-subtitle">
            Manage HireHaat service categories, service listings, visibility, and display order.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={() => {
              setEditingCategory(null);
              setCatModalOpen(true);
            }}
          >
            <Plus size={15} />
            <span>Add Category</span>
          </button>
          <button
            type="button"
            className="adash-btn-yellow"
            onClick={() => {
              setEditingService(null);
              setSvcModalOpen(true);
            }}
          >
            <Plus size={16} />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="adash-summary-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Categories</div>
          <div className="adash-summary-value">{summary.totalCategories}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Active Categories</div>
          <div className="adash-summary-value">{summary.activeCategories}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Total Services</div>
          <div className="adash-summary-value">{summary.totalServices}</div>
        </div>
        <div className="adash-summary-card">
          <div className="adash-summary-label">Active Services</div>
          <div className="adash-summary-value">{summary.activeServices}</div>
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

      {/* Section Tabs */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }} role="tablist" aria-label="Service Management Sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "categories"}
          className={activeTab === "categories" ? "adash-btn-yellow" : "adash-btn-secondary"}
          onClick={() => setActiveTab("categories")}
        >
          <FolderTree size={16} />
          <span>Categories ({summary.totalCategories})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "services"}
          className={activeTab === "services" ? "adash-btn-yellow" : "adash-btn-secondary"}
          onClick={() => setActiveTab("services")}
        >
          <Layers size={16} />
          <span>Services ({summary.totalServices})</span>
        </button>
      </div>

      {/* SECTION A: CATEGORIES */}
      {activeTab === "categories" && (
        <>
          <div className="adash-toolbar">
            <input
              type="text"
              placeholder="Search categories by name, slug, or description..."
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              aria-label="Search categories"
            />
            <select
              value={catStatus}
              onChange={(e) => setCatStatus(e.target.value)}
              aria-label="Filter categories by status"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="adash-table-card">
            <div className="adash-table-scroll">
              <table className="adash-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Services</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {catLoading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                        Loading categories...
                      </td>
                    </tr>
                  ) : categories.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                        No categories match the current filters.
                      </td>
                    </tr>
                  ) : (
                    categories.map((cat) => {
                      const imgSrc = resolveCategoryFallbackImage(cat);
                      return (
                        <tr key={cat._id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              {imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={cat.name}
                                  className="adash-avatar"
                                  style={{ objectPosition: "center" }}
                                />
                              ) : (
                                <div className="adash-avatar">{cat.name.slice(0, 2).toUpperCase()}</div>
                              )}
                              <div>
                                <div style={{ fontWeight: 700, color: "#111111" }}>{cat.name}</div>
                                <div style={{ fontSize: 12, color: "#71717a" }}>/{cat.slug}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ maxWidth: 320, color: "#52525b" }}>
                            {cat.description || "—"}
                          </td>
                          <td>
                            <strong>{cat.activeServices ?? 0}</strong> active /{" "}
                            {cat.totalServices ?? 0} total
                          </td>
                          <td>{cat.displayOrder ?? 0}</td>
                          <td>
                            <span
                              className={`adash-status ${
                                cat.isActive ? "published" : "hidden"
                              }`}
                            >
                              {cat.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            <div className="adash-actions-cell">
                              <button
                                type="button"
                                className="adash-btn-secondary"
                                onClick={() => {
                                  setEditingCategory(cat);
                                  setCatModalOpen(true);
                                }}
                              >
                                <Edit3 size={14} />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                className="adash-btn-secondary"
                                disabled={busyId === cat._id}
                                onClick={() => handleToggleCategoryStatus(cat)}
                              >
                                {cat.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                                <span>{cat.isActive ? "Deactivate" : "Activate"}</span>
                              </button>
                              <button
                                type="button"
                                className="adash-btn-danger"
                                disabled={busyId === cat._id}
                                onClick={() => {
                                  setDeleteBlockedMsg("");
                                  setDeleteTarget({ kind: "category", item: cat });
                                }}
                              >
                                <Trash2 size={14} />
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
        </>
      )}

      {/* SECTION B: SERVICES */}
      {activeTab === "services" && (
        <>
          <div className="adash-toolbar">
            <input
              type="text"
              placeholder="Search services by name, slug, or description..."
              value={svcSearch}
              onChange={(e) => setSvcSearch(e.target.value)}
              aria-label="Search services"
            />
            <select
              value={svcCategory}
              onChange={(e) => setSvcCategory(e.target.value)}
              aria-label="Filter services by category"
            >
              <option value="">All Categories</option>
              {allCategoriesList.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                  {!cat.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
            <select
              value={svcStatus}
              onChange={(e) => setSvcStatus(e.target.value)}
              aria-label="Filter services by status"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="adash-table-card">
            <div className="adash-table-scroll">
              <table className="adash-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Category</th>
                    <th>Short Description</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {svcLoading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                        Loading services...
                      </td>
                    </tr>
                  ) : services.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 36, color: "#71717a" }}>
                        No services match the current filters.
                      </td>
                    </tr>
                  ) : (
                    services.map((svc) => {
                      const catName =
                        typeof svc.category === "object" && svc.category !== null
                          ? svc.category.name
                          : "—";
                      const catInactive =
                        typeof svc.category === "object" &&
                        svc.category !== null &&
                        svc.category.isActive === false;
                      const imgSrc = resolveServiceFallbackImage(svc, catName);
                      return (
                        <tr key={svc._id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              {imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={svc.name}
                                  className="adash-avatar"
                                  style={{ objectPosition: "center" }}
                                />
                              ) : (
                                <div className="adash-avatar">{svc.name.slice(0, 2).toUpperCase()}</div>
                              )}
                              <div>
                                <div style={{ fontWeight: 700, color: "#111111" }}>{svc.name}</div>
                                <div style={{ fontSize: 12, color: "#71717a" }}>
                                  /services/{svc.slug}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600 }}>{catName}</span>
                            {catInactive && (
                              <span
                                style={{
                                  display: "block",
                                  fontSize: 11,
                                  color: "#b45309",
                                  fontWeight: 600,
                                }}
                              >
                                Category inactive
                              </span>
                            )}
                          </td>
                          <td style={{ maxWidth: 300, color: "#52525b" }}>
                            {svc.shortDescription || "—"}
                          </td>
                          <td>{svc.displayOrder ?? 0}</td>
                          <td>
                            <span
                              className={`adash-status ${
                                svc.isActive ? "published" : "hidden"
                              }`}
                            >
                              {svc.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            <div className="adash-actions-cell">
                              <button
                                type="button"
                                className="adash-btn-secondary"
                                onClick={() => {
                                  setEditingService(svc);
                                  setSvcModalOpen(true);
                                }}
                              >
                                <Edit3 size={14} />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                className="adash-btn-secondary"
                                disabled={busyId === svc._id}
                                onClick={() => handleToggleServiceStatus(svc)}
                              >
                                {svc.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                                <span>{svc.isActive ? "Deactivate" : "Activate"}</span>
                              </button>
                              <button
                                type="button"
                                className="adash-btn-danger"
                                disabled={busyId === svc._id}
                                onClick={() => {
                                  setDeleteBlockedMsg("");
                                  setDeleteTarget({ kind: "service", item: svc });
                                }}
                              >
                                <Trash2 size={14} />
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
        </>
      )}

      {/* Category Add/Edit Modal */}
      {catModalOpen && (
        <CategoryFormModal
          key={editingCategory?._id || "new-category"}
          editingCategory={editingCategory}
          onClose={() => {
            setCatModalOpen(false);
            setEditingCategory(null);
          }}
          onSaved={async (msg) => {
            setCatModalOpen(false);
            setEditingCategory(null);
            await refreshAll(msg);
          }}
        />
      )}

      {/* Service Add/Edit Modal */}
      {svcModalOpen && (
        <ServiceFormModal
          key={editingService?._id || "new-service"}
          editingService={editingService}
          categories={allCategoriesList}
          onClose={() => {
            setSvcModalOpen(false);
            setEditingService(null);
          }}
          onSaved={async (msg) => {
            setSvcModalOpen(false);
            setEditingService(null);
            await refreshAll(msg);
          }}
        />
      )}

      {/* Safe Deletion Confirmation Modal */}
      {deleteTarget && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 480 }}>
            <div className="adash-modal-head">
              <h2>
                Confirm {deleteTarget.kind === "category" ? "Category" : "Service"} Deletion
              </h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteBlockedMsg("");
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="adash-modal-body">
              {deleteBlockedMsg ? (
                <div className="auth-banner auth-banner-error" role="alert">
                  <AlertCircle size={16} />
                  <span>{deleteBlockedMsg}</span>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 14, color: "#3f3f46", lineHeight: 1.55 }}>
                  Are you sure you want to permanently delete{" "}
                  <strong>{deleteTarget.item.name}</strong>? Records referenced by existing
                  services, providers, or bookings cannot be deleted and should be deactivated
                  instead.
                </p>
              )}
            </div>
            <div className="adash-modal-foot">
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteBlockedMsg("");
                }}
              >
                Cancel
              </button>
              {deleteBlockedMsg ? (
                <button
                  type="button"
                  className="adash-btn-yellow"
                  disabled={busyId === deleteTarget.item._id}
                  onClick={handleDeactivateFromDeleteModal}
                >
                  Deactivate Instead
                </button>
              ) : (
                <button
                  type="button"
                  className="adash-btn-danger"
                  disabled={busyId === deleteTarget.item._id}
                  onClick={handleConfirmDelete}
                >
                  {busyId === deleteTarget.item._id ? "Deleting..." : "Delete Permanently"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
