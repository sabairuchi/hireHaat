import { useEffect, useState } from "react";
import { AlertCircle, Upload, X } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminCreateCategory,
  adminUpdateCategory,
  buildCategoryFormData,
  resolveCategoryFallbackImage,
} from "../../services/catalogueService";

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function slugify(value = "") {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function CategoryFormModal({ editingCategory, onClose, onSaved }) {
  const isEdit = Boolean(editingCategory);
  const [slugTouched, setSlugTouched] = useState(isEdit);

  const [form, setForm] = useState({
    name: editingCategory?.name || "",
    slug: editingCategory?.slug || "",
    description: editingCategory?.description || "",
    displayOrder:
      editingCategory?.displayOrder !== undefined &&
      editingCategory?.displayOrder !== null
        ? String(editingCategory.displayOrder)
        : "0",
    isActive: editingCategory ? Boolean(editingCategory.isActive) : true,
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(() =>
    editingCategory ? resolveCategoryFallbackImage(editingCategory) : ""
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

  const handleNameChange = (value) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }));
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.includes(file.type)) {
      setErrorMsg("Only JPEG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
      setErrorMsg("Category image must be between 1 byte and 5 MB.");
      return;
    }

    setErrorMsg("");
    setSelectedFile(file);
    setRemoveExistingImage(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = form.name.trim();
    const trimmedSlug = slugify(form.slug || trimmedName);
    if (trimmedName.length < 2) {
      setErrorMsg("Category name must be at least 2 characters.");
      return;
    }
    if (!trimmedSlug) {
      setErrorMsg("Please provide a valid URL slug.");
      return;
    }

    const orderNum = Number(form.displayOrder || 0);
    if (!Number.isFinite(orderNum) || orderNum < 0) {
      setErrorMsg("Display order must be 0 or greater.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const fd = buildCategoryFormData(
        {
          ...form,
          name: trimmedName,
          slug: trimmedSlug,
          displayOrder: Math.floor(orderNum),
        },
        selectedFile,
        removeExistingImage
      );
      const res = isEdit
        ? await adminUpdateCategory(editingCategory._id, fd)
        : await adminCreateCategory(fd);
      onSaved(res?.message || `Category ${isEdit ? "updated" : "created"} successfully.`);
    } catch (error) {
      setErrorMsg(
        extractApiErrorMessage(error, "Unable to save category. Please check inputs.")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
      <div className="adash-modal">
        <div className="adash-modal-head">
          <h2>{isEdit ? `Edit Category: ${editingCategory.name}` : "Add New Category"}</h2>
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={onClose}
            aria-label="Close category modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="adash-modal-body">
            {errorMsg && (
              <div className="auth-banner auth-banner-error" role="alert">
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="adash-form-grid">
              <div className="adash-field">
                <label htmlFor="cat-name">Category Name *</label>
                <input
                  id="cat-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Beauty & Wellness"
                  required
                  maxLength={100}
                />
              </div>

              <div className="adash-field">
                <label htmlFor="cat-slug">Unique Slug *</label>
                <input
                  id="cat-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((p) => ({ ...p, slug: e.target.value.toLowerCase() }));
                  }}
                  placeholder="e.g. beauty-and-wellness"
                  required
                />
              </div>

              <div className="adash-field">
                <label htmlFor="cat-order">Display Order</label>
                <input
                  id="cat-order"
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                />
              </div>

              <div className="adash-field">
                <label htmlFor="cat-status">Status</label>
                <select
                  id="cat-status"
                  value={form.isActive ? "active" : "inactive"}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isActive: e.target.value === "active" }))
                  }
                >
                  <option value="active">Active (Visible to customers)</option>
                  <option value="inactive">Inactive (Hidden from customers)</option>
                </select>
              </div>

              <div className="adash-field full">
                <label htmlFor="cat-desc">Description</label>
                <textarea
                  id="cat-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Short summary of services inside this category..."
                  maxLength={500}
                />
              </div>

              <div className="adash-field full">
                <label>Category Image (JPEG, PNG, WebP • Max 5 MB)</label>
                <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Category preview"
                      className="adash-avatar"
                      style={{ width: 64, height: 64, objectPosition: "center" }}
                    />
                  ) : (
                    <div
                      className="adash-avatar"
                      style={{ width: 64, height: 64, fontSize: 12, color: "#71717a" }}
                    >
                      No Img
                    </div>
                  )}

                  <label className="adash-btn-secondary" style={{ cursor: "pointer" }}>
                    <Upload size={15} />
                    <span>{previewUrl ? "Replace Image" : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImagePick}
                      style={{ display: "none" }}
                    />
                  </label>

                  {(selectedFile || editingCategory?.image) && (
                    <button
                      type="button"
                      className="adash-btn-danger"
                      onClick={() => {
                        setSelectedFile(null);
                        setRemoveExistingImage(true);
                        setPreviewUrl("");
                      }}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="adash-modal-foot">
            <button type="button" className="adash-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="adash-btn-yellow" disabled={saving}>
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
