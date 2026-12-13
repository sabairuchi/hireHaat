import { useEffect, useState } from "react";
import { AlertCircle, Upload, X } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminCreateService,
  adminUpdateService,
  buildServiceFormData,
  resolveServiceFallbackImage,
} from "../../services/catalogueService";

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const EXCLUDED_SERVICE_REGEX =
  /\b(paint|painting|repaint|repainting|painter|carpenter|carpentry|wall[- ]?putty|wall[- ]?crack|waterproof|waterproofing|dampness)\b/i;

function slugify(value = "") {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ServiceFormModal({
  editingService,
  categories = [],
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(editingService);
  const [slugTouched, setSlugTouched] = useState(isEdit);

  const initialCategoryId =
    typeof editingService?.category === "object" && editingService?.category !== null
      ? editingService.category._id
      : editingService?.category || categories[0]?._id || "";

  const [form, setForm] = useState({
    name: editingService?.name || "",
    slug: editingService?.slug || "",
    category: initialCategoryId,
    shortDescription: editingService?.shortDescription || "",
    fullDescription: editingService?.fullDescription || "",
    variantsText: Array.isArray(editingService?.variants)
      ? editingService.variants.join(", ")
      : "",
    displayOrder:
      editingService?.displayOrder !== undefined &&
      editingService?.displayOrder !== null
        ? String(editingService.displayOrder)
        : "0",
    isActive: editingService ? Boolean(editingService.isActive) : true,
    isPopular: editingService ? Boolean(editingService.isPopular) : false,
    pricingType: editingService?.pricingType || "fixed",
    basePrice:
      editingService?.basePrice !== null && editingService?.basePrice !== undefined
        ? String(editingService.basePrice)
        : "",
    estimatedDuration: editingService?.estimatedDuration || "",
    variantPricesText: Array.isArray(editingService?.variantPrices)
      ? editingService.variantPrices
          .map((vp) => `${vp.variantName}: ${vp.price}`)
          .join(", ")
      : "",
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(() => {
    if (!editingService) return "";
    const catName =
      typeof editingService.category === "object"
        ? editingService.category?.name
        : "";
    return resolveServiceFallbackImage(editingService, catName);
  });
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
      setErrorMsg("Service image must be between 1 byte and 5 MB.");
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
      setErrorMsg("Service name must be at least 2 characters.");
      return;
    }
    if (EXCLUDED_SERVICE_REGEX.test(trimmedName)) {
      setErrorMsg(
        "Painting, Carpentry, Wall Putty, Wall-Crack Repair, and Waterproofing are excluded from the HireHaat catalogue."
      );
      return;
    }
    if (!trimmedSlug) {
      setErrorMsg("Please provide a valid URL slug.");
      return;
    }
    if (!form.category) {
      setErrorMsg("Please select a category.");
      return;
    }

    const orderNum = Number(form.displayOrder || 0);
    if (!Number.isFinite(orderNum) || orderNum < 0) {
      setErrorMsg("Display order must be 0 or greater.");
      return;
    }

    const seenVariants = new Set();
    const variants = [];
    for (const rawItem of form.variantsText.split(",")) {
      const cleaned = rawItem.trim().slice(0, 60);
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seenVariants.has(key)) continue;
      seenVariants.add(key);
      variants.push(cleaned);
      if (variants.length >= 12) break;
    }

    const variantPrices = [];
    for (const pair of form.variantPricesText.split(",")) {
      const [rawName, rawPrice] = pair.split(":");
      const variantName = String(rawName || "").trim().slice(0, 60);
      const priceNum = Number(String(rawPrice || "").trim());
      if (variantName && Number.isFinite(priceNum) && priceNum >= 0) {
        variantPrices.push({ variantName, price: Math.round(priceNum * 100) / 100 });
      }
    }

    setSaving(true);
    setErrorMsg("");
    try {
      const fd = buildServiceFormData(
        {
          ...form,
          name: trimmedName,
          slug: trimmedSlug,
          displayOrder: Math.floor(orderNum),
          variants,
          variantPrices,
        },
        selectedFile,
        removeExistingImage
      );
      const res = isEdit
        ? await adminUpdateService(editingService._id, fd)
        : await adminCreateService(fd);
      onSaved(res?.message || `Service ${isEdit ? "updated" : "created"} successfully.`);
    } catch (error) {
      setErrorMsg(
        extractApiErrorMessage(error, "Unable to save service. Please check inputs.")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adash-modal-backdrop" role="dialog" aria-modal="true">
      <div className="adash-modal">
        <div className="adash-modal-head">
          <h2>{isEdit ? `Edit Service: ${editingService.name}` : "Add New Service"}</h2>
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={onClose}
            aria-label="Close service modal"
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
                <label htmlFor="svc-name">Service Name *</label>
                <input
                  id="svc-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. AC Servicing"
                  required
                  maxLength={120}
                />
              </div>

              <div className="adash-field">
                <label htmlFor="svc-slug">Unique Slug *</label>
                <input
                  id="svc-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((p) => ({ ...p, slug: e.target.value.toLowerCase() }));
                  }}
                  placeholder="e.g. ac-servicing"
                  required
                />
              </div>

              <div className="adash-field">
                <label htmlFor="svc-category">Category *</label>
                <select
                  id="svc-category"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  required
                >
                  <option value="" disabled>
                    Select a category
                  </option>
                  {categories.map((cat) => {
                    const isDisabled =
                      !cat.isActive && String(cat._id) !== String(initialCategoryId);
                    return (
                      <option key={cat._id} value={cat._id} disabled={isDisabled}>
                        {cat.name}
                        {!cat.isActive ? " (Inactive)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="adash-field">
                <label htmlFor="svc-order">Display Order</label>
                <input
                  id="svc-order"
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                />
              </div>

              <div className="adash-field">
                <label htmlFor="svc-status">Status</label>
                <select
                  id="svc-status"
                  value={form.isActive ? "active" : "inactive"}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isActive: e.target.value === "active" }))
                  }
                >
                  <option value="active">Active (Visible to customers)</option>
                  <option value="inactive">Inactive (Hidden from customers)</option>
                </select>
              </div>

              <div className="adash-field">
                <label htmlFor="svc-popular">Popular Carousel</label>
                <select
                  id="svc-popular"
                  value={form.isPopular ? "yes" : "no"}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isPopular: e.target.value === "yes" }))
                  }
                >
                  <option value="no">Standard Listing</option>
                  <option value="yes">Featured in Popular Services</option>
                </select>
              </div>

              <div className="adash-field full">
                <label htmlFor="svc-short-desc">Short Description</label>
                <input
                  id="svc-short-desc"
                  type="text"
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, shortDescription: e.target.value }))
                  }
                  placeholder="Concise one-line summary shown on cards and hero..."
                  maxLength={300}
                />
              </div>

              <div className="adash-field full">
                <label htmlFor="svc-full-desc">Full Description</label>
                <textarea
                  id="svc-full-desc"
                  rows={3}
                  value={form.fullDescription}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fullDescription: e.target.value }))
                  }
                  placeholder="Detailed service scope shown on the Service Details page..."
                  maxLength={2500}
                />
              </div>

              <div className="adash-field full">
                <label htmlFor="svc-variants">Service Options / Variants (comma-separated)</label>
                <input
                  id="svc-variants"
                  type="text"
                  value={form.variantsText}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, variantsText: e.target.value }))
                  }
                  placeholder="e.g. Split AC, Window AC"
                />
              </div>

              <div className="adash-field">
                <label htmlFor="svc-pricing-type">Admin Pricing Type</label>
                <select
                  id="svc-pricing-type"
                  value={form.pricingType}
                  onChange={(e) => setForm((p) => ({ ...p, pricingType: e.target.value }))}
                >
                  <option value="fixed">Fixed Price (INR)</option>
                  <option value="quotation">Quotation-Based</option>
                </select>
              </div>

              <div className="adash-field">
                <label htmlFor="svc-base-price">Standard Base Price (₹ INR)</label>
                <input
                  id="svc-base-price"
                  type="number"
                  min={0}
                  step="1"
                  value={form.basePrice}
                  onChange={(e) => setForm((p) => ({ ...p, basePrice: e.target.value }))}
                  placeholder="e.g. 499"
                />
              </div>

              <div className="adash-field">
                <label htmlFor="svc-duration">Estimated Duration</label>
                <input
                  id="svc-duration"
                  type="text"
                  maxLength={60}
                  value={form.estimatedDuration}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, estimatedDuration: e.target.value }))
                  }
                  placeholder="e.g. 45–60 mins"
                />
              </div>

              <div className="adash-field full">
                <label htmlFor="svc-variant-prices">
                  Variant Prices (optional, format: Variant: Price, ...)
                </label>
                <input
                  id="svc-variant-prices"
                  type="text"
                  value={form.variantPricesText}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, variantPricesText: e.target.value }))
                  }
                  placeholder="e.g. Split AC: 599, Window AC: 449"
                />
              </div>

              <div className="adash-field full">
                <label>Service Image (JPEG, PNG, WebP • Max 5 MB)</label>
                <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Service preview"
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

                  {(selectedFile || editingService?.image) && (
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
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Service"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
