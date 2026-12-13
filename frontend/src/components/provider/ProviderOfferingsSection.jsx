import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Edit3, Eye, EyeOff, Plus, Upload, X } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { fetchPublicCatalogue, resolveCatalogueImageUrl } from "../../services/catalogueService";
import {
  createProviderOffering,
  listMyOfferings,
  toggleProviderOfferingStatus,
  updateProviderOffering,
} from "../../services/providerService";

export default function ProviderOfferingsSection() {
  const [offerings, setOfferings] = useState([]);
  const [catalogueServices, setCatalogueServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffering, setEditingOffering] = useState(null);
  const [serviceId, setServiceId] = useState("");
  const [description, setDescription] = useState("");
  const [selectedVariants, setSelectedVariants] = useState([]);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadData = async () => {
    try {
      const [myList, catData] = await Promise.all([
        listMyOfferings(),
        fetchPublicCatalogue(),
      ]);
      setOfferings(Array.isArray(myList) ? myList : []);
      setCatalogueServices(Array.isArray(catData?.services) ? catData.services : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to load your service offerings."),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([listMyOfferings(), fetchPublicCatalogue()])
      .then(([myList, catData]) => {
        if (!active) return;
        setOfferings(Array.isArray(myList) ? myList : []);
        setCatalogueServices(Array.isArray(catData?.services) ? catData.services : []);
      })
      .catch((error) => {
        if (!active) return;
        setFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to load your service offerings."),
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedCatalogueService = catalogueServices.find(
    (s) => String(s._id) === String(serviceId)
  );

  const openAddModal = () => {
    setEditingOffering(null);
    setServiceId(catalogueServices[0]?._id || "");
    setDescription("");
    setSelectedVariants([]);
    setFile(null);
    setModalOpen(true);
  };

  const openEditModal = (off) => {
    setEditingOffering(off);
    setServiceId(off.service?._id || "");
    setDescription(off.description || "");
    setSelectedVariants(Array.isArray(off.selectedVariants) ? off.selectedVariants : []);
    setFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const fd = new FormData();
      if (!editingOffering) fd.append("service", serviceId);
      fd.append("description", description.trim());
      fd.append("selectedVariants", JSON.stringify(selectedVariants));
      if (file) fd.append("image", file);

      const res = editingOffering
        ? await updateProviderOffering(editingOffering._id, fd)
        : await createProviderOffering(fd);

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: res?.message || "Service offering saved.",
      });
      await loadData();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to save service offering."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (off) => {
    if (busyId) return;
    setBusyId(off._id);
    try {
      const res = await toggleProviderOfferingStatus(off._id, !off.isActive);
      setFeedback({ type: "success", text: res?.message || "Status updated." });
      await loadData();
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update status."),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="pdash-card" aria-label="My Service Offerings">
      <div className="pdash-card-header">
        <div>
          <h2 className="pdash-card-title">My Service Offerings</h2>
          <p className="pdash-card-sub">
            Create offerings from active HireHaat catalogue services. Pricing is controlled by HireHaat admins.
          </p>
        </div>
        <button type="button" className="pdash-btn-yellow" onClick={openAddModal}>
          <Plus size={15} />
          <span>Add Service Offering</span>
        </button>
      </div>

      {feedback.text && (
        <div className={`pdash-alert ${feedback.type}`} role="status">
          {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <p style={{ color: "#71717a", fontSize: 14 }}>Loading your offerings...</p>
      ) : offerings.length === 0 ? (
        <p style={{ color: "#71717a", fontSize: 14 }}>
          You haven&apos;t added any service offerings yet. Click &ldquo;Add Service Offering&rdquo; to get started.
        </p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {offerings.map((off) => (
            <div
              key={off._id}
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
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {off.image && (
                  <img
                    src={resolveCatalogueImageUrl(off.image)}
                    alt={off.service?.name}
                    style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover" }}
                  />
                )}
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>
                    {off.service?.name || "Service"} ({off.category?.name || "Category"})
                  </div>
                  <div style={{ fontSize: 12.5, color: "#52525b" }}>
                    Approval: <strong>{off.approvalStatus}</strong> •{" "}
                    {off.isActive ? "Active" : "Inactive"}
                    {off.service?.basePrice != null &&
                      ` • Admin Price: ₹${off.service.basePrice}`}
                  </div>
                  {off.rejectionReason && (
                    <div style={{ fontSize: 12.5, color: "#b91c1c", marginTop: 2 }}>
                      Reason: {off.rejectionReason}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="pdash-btn-secondary"
                  onClick={() => openEditModal(off)}
                >
                  <Edit3 size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="pdash-btn-secondary"
                  disabled={busyId === off._id}
                  onClick={() => handleToggleActive(off)}
                >
                  {off.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{off.isActive ? "Deactivate" : "Activate"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adash-modal" style={{ maxWidth: 540 }}>
            <div className="adash-modal-head">
              <h2>{editingOffering ? "Edit Service Offering" : "Add Service Offering"}</h2>
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="adash-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {!editingOffering && (
                  <div className="adash-field">
                    <label htmlFor="off-service">Catalogue Service *</label>
                    <select
                      id="off-service"
                      value={serviceId}
                      onChange={(e) => {
                        setServiceId(e.target.value);
                        setSelectedVariants([]);
                      }}
                      required
                    >
                      {catalogueServices.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name} ({s.category})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedCatalogueService?.variants?.length > 0 && (
                  <div className="adash-field">
                    <label>Supported Variants</label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {selectedCatalogueService.variants.map((v) => {
                        const checked = selectedVariants.includes(v);
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() =>
                              setSelectedVariants((prev) =>
                                checked ? prev.filter((x) => x !== v) : [...prev, v]
                              )
                            }
                            style={{
                              padding: "5px 11px",
                              borderRadius: 999,
                              border: `1px solid ${checked ? "#111" : "#d4d4d8"}`,
                              background: checked ? "#facc15" : "#fff",
                              fontSize: 12.5,
                              fontWeight: checked ? 700 : 500,
                              cursor: "pointer",
                            }}
                          >
                            {v}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="adash-field">
                  <label htmlFor="off-desc">Offering Description</label>
                  <textarea
                    id="off-desc"
                    rows={3}
                    maxLength={1000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your experience and approach for this service..."
                  />
                </div>

                <div className="adash-field">
                  <label>Offering Image (JPEG, PNG, WebP • Max 5 MB)</label>
                  <label className="adash-btn-secondary" style={{ cursor: "pointer", width: "fit-content" }}>
                    <Upload size={15} />
                    <span>{file ? file.name : "Choose Image"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>
              </div>
              <div className="adash-modal-foot">
                <button type="button" className="adash-btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="adash-btn-yellow" disabled={saving}>
                  {saving ? "Saving..." : "Save Offering"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
