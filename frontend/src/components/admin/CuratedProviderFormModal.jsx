import { useEffect, useState } from "react";
import { AlertCircle, Upload, X } from "lucide-react";
import {
  ALL_SERVICES_CATALOGUE,
  SERVICE_CATEGORIES,
} from "../../data/allServicesData";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminCreateCuratedProvider,
  adminUpdateCuratedProvider,
  buildCuratedProviderFormData,
  resolveCuratedImageUrl,
} from "../../services/curatedProviderService";

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function CuratedProviderFormModal({
  editingProvider,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(editingProvider);
  const [form, setForm] = useState({
    fullName: editingProvider?.fullName || "",
    profession: editingProvider?.profession || "",
    category: editingProvider?.category || SERVICE_CATEGORIES[0].id,
    services: Array.isArray(editingProvider?.services)
      ? editingProvider.services
      : [],
    experience:
      editingProvider?.experience !== null &&
      editingProvider?.experience !== undefined
        ? String(editingProvider.experience)
        : "",
    location: editingProvider?.location || "",
    shortDescription: editingProvider?.shortDescription || "",
    about: editingProvider?.about || "",
    visibility: editingProvider?.visibility || "hidden",
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(() =>
    resolveCuratedImageUrl(editingProvider?.profileImage)
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setErrorMsg("Only JPEG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
      setErrorMsg("Profile image must be between 1 byte and 5 MB.");
      return;
    }

    setErrorMsg("");
    setSelectedFile(file);
    setRemoveExistingImage(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const toggleService = (serviceName) => {
    setForm((prev) => {
      const exists = prev.services.includes(serviceName);
      return {
        ...prev,
        services: exists
          ? prev.services.filter((s) => s !== serviceName)
          : [...prev.services, serviceName],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (form.fullName.trim().length < 2 || form.fullName.trim().length > 100) {
      setErrorMsg("Full name must be between 2 and 100 characters.");
      return;
    }
    if (form.profession.trim().length < 2 || form.profession.trim().length > 120) {
      setErrorMsg("Profession must be between 2 and 120 characters.");
      return;
    }
    if (form.experience !== "") {
      const exp = Number(form.experience);
      if (Number.isNaN(exp) || exp < 0 || exp > 80) {
        setErrorMsg("Experience must be between 0 and 80 years.");
        return;
      }
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const fd = buildCuratedProviderFormData(
        form,
        selectedFile,
        removeExistingImage
      );
      const res = isEdit
        ? await adminUpdateCuratedProvider(editingProvider._id, fd)
        : await adminCreateCuratedProvider(fd);
      onSaved(res?.message || "Curated provider saved successfully.");
    } catch (error) {
      setErrorMsg(
        extractApiErrorMessage(error, "Unable to save curated provider.")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="adash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? "Edit Curated Provider" : "Add Curated Provider"}
      onClick={onClose}
    >
      <div className="adash-modal" onClick={(e) => e.stopPropagation()}>
        <div className="adash-modal-head">
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
            {isEdit ? "Edit Curated Provider" : "Add Curated Provider"}
          </h2>
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {errorMsg && (
          <div className="auth-banner auth-banner-error" role="alert" style={{ marginBottom: 14 }}>
            <AlertCircle size={17} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="adash-form-grid">
          <div className="adash-field full">
            <label>Profile Photograph (JPEG, PNG, WebP up to 5 MB)</label>
            <div className="adash-preview-row">
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="adash-preview-img" />
              ) : (
                <span className="adash-avatar">PRO</span>
              )}
              <label className="adash-btn-secondary" style={{ cursor: "pointer" }}>
                <Upload size={14} />
                <span>{previewUrl ? "Replace Photo" : "Upload Photo"}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  style={{ display: "none" }}
                  onChange={handleImagePick}
                />
              </label>
              {previewUrl && (
                <button
                  type="button"
                  className="adash-btn-secondary"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl("");
                    setRemoveExistingImage(true);
                  }}
                >
                  Remove Photo
                </button>
              )}
            </div>
          </div>

          <div className="adash-field">
            <label htmlFor="cp-fullname">Full Name *</label>
            <input
              id="cp-fullname"
              type="text"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              required
            />
          </div>

          <div className="adash-field">
            <label htmlFor="cp-profession">Profession *</label>
            <input
              id="cp-profession"
              type="text"
              placeholder="e.g. Senior AC Technician"
              value={form.profession}
              onChange={(e) => setForm((p) => ({ ...p, profession: e.target.value }))}
              required
            />
          </div>

          <div className="adash-field">
            <label htmlFor="cp-category">Category *</label>
            <select
              id="cp-category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.title}
                </option>
              ))}
            </select>
          </div>

          <div className="adash-field">
            <label htmlFor="cp-exp">Years of Experience</label>
            <input
              id="cp-exp"
              type="number"
              min={0}
              max={80}
              step="0.5"
              placeholder="e.g. 6"
              value={form.experience}
              onChange={(e) => setForm((p) => ({ ...p, experience: e.target.value }))}
            />
          </div>

          <div className="adash-field">
            <label htmlFor="cp-location">Location</label>
            <input
              id="cp-location"
              type="text"
              placeholder="e.g. Dwarka, New Delhi"
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            />
          </div>

          <div className="adash-field">
            <label htmlFor="cp-visibility">Visibility</label>
            <select
              id="cp-visibility"
              value={form.visibility}
              onChange={(e) => setForm((p) => ({ ...p, visibility: e.target.value }))}
            >
              <option value="published">Published (Visible on /professionals)</option>
              <option value="hidden">Hidden (Admin only)</option>
            </select>
          </div>

          <div className="adash-field full">
            <label>Services Offered (HireHaat Catalogue)</label>
            <div className="adash-services-grid">
              {ALL_SERVICES_CATALOGUE.map((svc) => (
                <label key={svc.id} className="adash-service-check">
                  <input
                    type="checkbox"
                    style={{ width: "auto" }}
                    checked={form.services.includes(svc.name)}
                    onChange={() => toggleService(svc.name)}
                  />
                  <span>{svc.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="adash-field full">
            <label htmlFor="cp-short">Short Description</label>
            <input
              id="cp-short"
              type="text"
              maxLength={280}
              placeholder="Brief 1-line introduction shown on directory cards..."
              value={form.shortDescription}
              onChange={(e) =>
                setForm((p) => ({ ...p, shortDescription: e.target.value }))
              }
            />
          </div>

          <div className="adash-field full">
            <label htmlFor="cp-about">About / Professional Introduction</label>
            <textarea
              id="cp-about"
              rows={3}
              maxLength={2000}
              placeholder="Detailed introduction shown on /professionals/:slug..."
              value={form.about}
              onChange={(e) => setForm((p) => ({ ...p, about: e.target.value }))}
            />
          </div>

          <div className="adash-field full" style={{ flexDirection: "row", gap: 10 }}>
            <button type="submit" className="adash-btn-yellow" disabled={saving}>
              {saving ? "Saving..." : "Save Provider"}
            </button>
            <button
              type="button"
              className="adash-btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
