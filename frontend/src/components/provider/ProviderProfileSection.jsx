import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Edit3 } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { updateProviderProfile } from "../../services/providerService";
import { fetchPublicCatalogue } from "../../services/catalogueService";

export default function ProviderProfileSection({ user, profile, onProfileUpdated }) {
  const [isEditing, setIsEditing] = useState(false);
  const [catalogue, setCatalogue] = useState({ categories: [], services: [] });

  const extractIds = (arr) =>
    Array.isArray(arr)
      ? arr.map((item) => (typeof item === "object" && item !== null ? item._id : item)).filter(Boolean)
      : [];

  const [form, setForm] = useState({
    fullName: profile?.user?.fullName || user?.fullName || "",
    phone: profile?.user?.phone || user?.phone || "",
    businessName: profile?.businessName || "",
    experienceYears: profile?.experienceYears ?? 0,
    serviceAreasText: Array.isArray(profile?.serviceAreas)
      ? profile.serviceAreas.join(", ")
      : "",
    description: profile?.description || "",
    categories: extractIds(profile?.categories),
    services: extractIds(profile?.services),
    availabilityStatus: profile?.availabilityStatus || "available",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;
    fetchPublicCatalogue()
      .then((data) => {
        if (!active) return;
        setCatalogue({
          categories: Array.isArray(data?.categories) ? data.categories : [],
          services: Array.isArray(data?.services) ? data.services : [],
        });
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  const startEdit = () => {
    setForm({
      fullName: profile?.user?.fullName || user?.fullName || "",
      phone: profile?.user?.phone || user?.phone || "",
      businessName: profile?.businessName || "",
      experienceYears: profile?.experienceYears ?? 0,
      serviceAreasText: Array.isArray(profile?.serviceAreas)
        ? profile.serviceAreas.join(", ")
        : "",
      description: profile?.description || "",
      categories: extractIds(profile?.categories),
      services: extractIds(profile?.services),
      availabilityStatus: profile?.availabilityStatus || "available",
    });
    setFeedback({ type: "", text: "" });
    setIsEditing(true);
  };

  const toggleCategory = (catId) => {
    setForm((prev) => {
      const exists = prev.categories.includes(catId);
      const nextCats = exists
        ? prev.categories.filter((id) => id !== catId)
        : [...prev.categories, catId];
      return { ...prev, categories: nextCats };
    });
  };

  const toggleService = (svcId) => {
    setForm((prev) => {
      const exists = prev.services.includes(svcId);
      const nextSvcs = exists
        ? prev.services.filter((id) => id !== svcId)
        : [...prev.services, svcId];
      return { ...prev, services: nextSvcs };
    });
  };

  const availableServices = useMemo(() => {
    if (form.categories.length === 0) return catalogue.services;
    return catalogue.services.filter((svc) =>
      form.categories.includes(svc.categoryId)
    );
  }, [catalogue.services, form.categories]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = form.fullName.trim();
    const trimmedPhone = form.phone.trim();
    const trimmedBusiness = form.businessName.trim();
    const trimmedDesc = form.description.trim();
    const years = Number(form.experienceYears);
    const serviceAreas = form.serviceAreasText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setFeedback({ type: "error", text: "Full name must be between 2 and 100 characters." });
      return;
    }
    if (!/^\+?[0-9]{7,15}$/.test(trimmedPhone)) {
      setFeedback({ type: "error", text: "Phone must contain 7–15 digits (optional +)." });
      return;
    }

    if (trimmedBusiness.length > 150) {
      setFeedback({
        type: "error",
        text: "Business / service title must be 150 characters or fewer.",
      });
      return;
    }

    if (!Number.isInteger(years) || years < 0 || years > 80) {
      setFeedback({
        type: "error",
        text: "Experience years must be a whole number between 0 and 80.",
      });
      return;
    }

    if (serviceAreas.length > 50 || serviceAreas.some((area) => area.length > 100)) {
      setFeedback({
        type: "error",
        text: "Provide up to 50 service areas, each 100 characters or fewer.",
      });
      return;
    }

    if (trimmedDesc.length > 1000) {
      setFeedback({
        type: "error",
        text: "Service description must be 1000 characters or fewer.",
      });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateProviderProfile({
        fullName: trimmedName,
        phone: trimmedPhone,
        businessName: trimmedBusiness,
        description: trimmedDesc,
        experienceYears: years,
        serviceAreas,
        categories: form.categories,
        services: form.services,
        availabilityStatus: form.availabilityStatus,
      });
      if (res?.data) {
        onProfileUpdated(res.data);
      }
      setIsEditing(false);
      setFeedback({
        type: "success",
        text: res?.message || "Provider profile updated successfully.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update provider profile."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="pdash-card" aria-label="Provider Profile">
      <div className="pdash-card-header">
        <div>
          <h2 className="pdash-card-title">Provider Profile &amp; Service Details</h2>
          <p className="pdash-card-sub">
            Manage your business name, experience, service areas, and service description.
          </p>
        </div>
        {!isEditing && (
          <button type="button" className="pdash-btn-secondary" onClick={startEdit}>
            <Edit3 size={14} />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {feedback.text && (
        <div className={`pdash-alert ${feedback.type}`} role="status">
          {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {isEditing ? (
        <form className="pdash-form" onSubmit={handleSave}>
          <div className="pdash-form-grid">
            <div className="pdash-field">
              <label htmlFor="prov-fullname">Full Name *</label>
              <input
                id="prov-fullname"
                type="text"
                maxLength={100}
                required
                value={form.fullName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fullName: e.target.value }))
                }
              />
            </div>

            <div className="pdash-field">
              <label htmlFor="prov-phone">Contact Phone *</label>
              <input
                id="prov-phone"
                type="tel"
                maxLength={20}
                required
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
              />
            </div>

            <div className="pdash-field">
              <label htmlFor="prov-business">Business / Service Title</label>
              <input
                id="prov-business"
                type="text"
                maxLength={150}
                placeholder="e.g., Kumar AC & Appliance Care"
                value={form.businessName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, businessName: e.target.value }))
                }
              />
            </div>

            <div className="pdash-field">
              <label htmlFor="prov-exp">Experience (Years)</label>
              <input
                id="prov-exp"
                type="number"
                min={0}
                max={80}
                step={1}
                value={form.experienceYears}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, experienceYears: e.target.value }))
                }
              />
            </div>

            <div className="pdash-field">
              <label htmlFor="prov-availability">Operational Availability</label>
              <select
                id="prov-availability"
                value={form.availabilityStatus}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, availabilityStatus: e.target.value }))
                }
              >
                <option value="available">Available for Work</option>
                <option value="unavailable">Currently Unavailable</option>
              </select>
            </div>

            <div className="pdash-field full">
              <label>Service Categories</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {catalogue.categories.map((cat) => {
                  const selected = form.categories.includes(cat._id);
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => toggleCategory(cat._id)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 999,
                        border: `1px solid ${selected ? "#111111" : "#d4d4d8"}`,
                        background: selected ? "#facc15" : "#ffffff",
                        color: "#111111",
                        fontSize: 13,
                        fontWeight: selected ? 700 : 500,
                        cursor: "pointer",
                      }}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pdash-field full">
              <label>Services Offered</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {availableServices.map((svc) => {
                  const selected = form.services.includes(svc._id);
                  return (
                    <button
                      key={svc._id}
                      type="button"
                      onClick={() => toggleService(svc._id)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 999,
                        border: `1px solid ${selected ? "#111111" : "#d4d4d8"}`,
                        background: selected ? "#fef08a" : "#ffffff",
                        color: "#111111",
                        fontSize: 12.5,
                        fontWeight: selected ? 700 : 500,
                        cursor: "pointer",
                      }}
                    >
                      {svc.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pdash-field full">
              <label htmlFor="prov-areas">Service Areas / Localities (comma-separated)</label>
              <input
                id="prov-areas"
                type="text"
                placeholder="e.g., Najafgarh, Dwarka, Janakpuri, Saket"
                value={form.serviceAreasText}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, serviceAreasText: e.target.value }))
                }
              />
              <span className="pdash-hint">
                Enter up to 50 localities or service areas separated by commas.
              </span>
            </div>

            <div className="pdash-field full">
              <label htmlFor="prov-desc">Service Description</label>
              <textarea
                id="prov-desc"
                rows={4}
                maxLength={1000}
                placeholder="Describe your expertise, services offered, and tools/certifications..."
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
              />
              <span className="pdash-hint">{form.description.length} / 1000 characters</span>
            </div>
          </div>

          <div className="pdash-doc-actions">
            <button type="submit" className="pdash-btn-yellow" disabled={saving}>
              {saving ? "Saving..." : "Save Profile"}
            </button>
            <button
              type="button"
              className="pdash-btn-secondary"
              onClick={() => {
                setIsEditing(false);
                setFeedback({ type: "", text: "" });
              }}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="pdash-info-grid">
          <div className="pdash-info-box">
            <span className="pdash-info-label">Partner Name</span>
            <span className="pdash-info-value">
              {profile?.user?.fullName || user?.fullName || "—"}
            </span>
          </div>
          <div className="pdash-info-box">
            <span className="pdash-info-label">Contact Phone</span>
            <span className="pdash-info-value">
              {profile?.user?.phone || user?.phone || "—"}
            </span>
          </div>
          <div className="pdash-info-box">
            <span className="pdash-info-label">Operational Availability</span>
            <span className="pdash-info-value" style={{ textTransform: "capitalize" }}>
              {profile?.availabilityStatus === "unavailable"
                ? "Currently Unavailable"
                : "Available for Work"}
            </span>
          </div>
          <div className="pdash-info-box">
            <span className="pdash-info-label">Business / Service Title</span>
            <span className="pdash-info-value">
              {profile?.businessName || "Not set yet"}
            </span>
          </div>
          <div className="pdash-info-box">
            <span className="pdash-info-label">Experience</span>
            <span className="pdash-info-value">
              {typeof profile?.experienceYears === "number"
                ? `${profile.experienceYears} yr${profile.experienceYears === 1 ? "" : "s"}`
                : "0 yrs"}
            </span>
          </div>
          <div className="pdash-info-box" style={{ gridColumn: "1 / -1" }}>
            <span className="pdash-info-label">Selected Categories &amp; Services</span>
            <span className="pdash-info-value">
              {Array.isArray(profile?.services) && profile.services.length > 0
                ? profile.services.map((s) => (typeof s === "object" ? s.name : s)).join(", ")
                : "No services selected yet — click Edit Profile to associate services."}
            </span>
          </div>
          <div className="pdash-info-box" style={{ gridColumn: "1 / -1" }}>
            <span className="pdash-info-label">Service Areas</span>
            <span className="pdash-info-value">
              {Array.isArray(profile?.serviceAreas) && profile.serviceAreas.length > 0
                ? profile.serviceAreas.join(", ")
                : "No service areas added yet"}
            </span>
          </div>
          <div className="pdash-info-box" style={{ gridColumn: "1 / -1" }}>
            <span className="pdash-info-label">Service Description</span>
            <span className="pdash-info-value" style={{ fontWeight: 500, lineHeight: 1.5 }}>
              {profile?.description || "No description added yet."}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
