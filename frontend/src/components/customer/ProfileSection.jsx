import { useState } from "react";
import { AlertCircle, CheckCircle2, Edit3 } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { updateCustomerProfile } from "../../services/customerService";

export default function ProfileSection({ user, createdAt, onProfileUpdated }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const formattedMemberSince = createdAt
    ? new Date(createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  const startEdit = () => {
    setForm({
      fullName: user?.fullName || "",
      phone: user?.phone || "",
    });
    setFeedback({ type: "", text: "" });
    setIsEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = form.fullName.trim();
    const trimmedPhone = form.phone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setFeedback({
        type: "error",
        text: "Full name must be between 2 and 100 characters.",
      });
      return;
    }

    if (!/^\+?[0-9]{7,15}$/.test(trimmedPhone)) {
      setFeedback({
        type: "error",
        text: "Please enter a valid phone number (7 to 15 digits, optional +).",
      });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateCustomerProfile({
        fullName: trimmedName,
        phone: trimmedPhone,
      });
      const updated = res?.data;
      if (updated) {
        onProfileUpdated({
          fullName: updated.fullName,
          phone: updated.phone,
        });
      }
      setIsEditing(false);
      setFeedback({
        type: "success",
        text: res?.message || "Profile updated successfully.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update profile."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="custdash-card" aria-label="Profile Information">
      <div className="custdash-card-header">
        <div>
          <h2 className="custdash-card-title">Profile Information</h2>
          <p className="custdash-card-sub">
            Keep your contact name and phone number up to date for bookings.
          </p>
        </div>
        {!isEditing && (
          <button type="button" className="custdash-btn-secondary" onClick={startEdit}>
            <Edit3 size={14} />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {feedback.text && (
        <div className={`custdash-alert ${feedback.type}`} role="status">
          {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {isEditing ? (
        <form className="custdash-form" onSubmit={handleSave}>
          <div className="custdash-form-grid">
            <div className="custdash-field">
              <label htmlFor="profile-fullname">Full Name</label>
              <input
                id="profile-fullname"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                required
              />
            </div>
            <div className="custdash-field">
              <label htmlFor="profile-phone">Phone Number</label>
              <input
                id="profile-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                required
              />
            </div>
          </div>
          <div className="custdash-form-actions">
            <button type="submit" className="custdash-btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              className="custdash-btn-secondary"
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
        <div className="custdash-info-grid">
          <div className="custdash-info-box">
            <span className="custdash-info-label">Full Name</span>
            <span className="custdash-info-value">{user?.fullName || "—"}</span>
          </div>
          <div className="custdash-info-box">
            <span className="custdash-info-label">Phone Number</span>
            <span className="custdash-info-value">{user?.phone || "—"}</span>
          </div>
          <div className="custdash-info-box">
            <span className="custdash-info-label">Email Address</span>
            <span className="custdash-info-value">{user?.email || "—"}</span>
          </div>
          <div className="custdash-info-box">
            <span className="custdash-info-label">Member Since</span>
            <span className="custdash-info-value">{formattedMemberSince}</span>
          </div>
        </div>
      )}
    </section>
  );
}
