import { useState } from "react";
import { AlertCircle, CheckCircle2, Edit3, Plus, Trash2 } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  addCustomerAddress,
  deleteCustomerAddress,
  fetchCustomerAddresses,
  updateCustomerAddress,
} from "../../services/customerService";

const EMPTY_ADDRESS = {
  label: "Home",
  houseNumber: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  landmark: "",
  isDefault: false,
};

export default function AddressesSection({
  addresses,
  isLoading,
  onAddressesChange,
  onActivateSection,
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_ADDRESS, isDefault: addresses.length === 0 });
    setFeedback({ type: "", text: "" });
    setShowForm(true);
    onActivateSection?.();
  };

  const openEdit = (addr) => {
    setEditingId(addr._id);
    setForm({
      label: addr.label || "Home",
      houseNumber: addr.houseNumber || "",
      street: addr.street || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || "",
      landmark: addr.landmark || "",
      isDefault: Boolean(addr.isDefault),
    });
    setFeedback({ type: "", text: "" });
    setShowForm(true);
    onActivateSection?.();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;

    const requiredFields = ["houseNumber", "street", "city", "state", "pincode"];
    for (const key of requiredFields) {
      if (!form[key].trim()) {
        setFeedback({
          type: "error",
          text: `Please fill in ${key === "houseNumber" ? "house / flat number" : key}.`,
        });
        return;
      }
    }

    if (!/^[1-9][0-9]{5}$/.test(form.pincode.trim())) {
      setFeedback({
        type: "error",
        text: "Please provide a valid 6-digit PIN code.",
      });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = editingId
        ? await updateCustomerAddress(editingId, form)
        : await addCustomerAddress(form);
      const refreshed = await fetchCustomerAddresses();
      onAddressesChange(Array.isArray(refreshed) ? refreshed : []);
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_ADDRESS);
      setFeedback({
        type: "success",
        text: res?.message || (editingId ? "Address updated successfully." : "Address added successfully."),
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to save address."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addr) => {
    if (addr.isDefault) return;
    setFeedback({ type: "", text: "" });
    try {
      await updateCustomerAddress(addr._id, { isDefault: true });
      const refreshed = await fetchCustomerAddresses();
      onAddressesChange(Array.isArray(refreshed) ? refreshed : []);
      setFeedback({ type: "success", text: "Default address updated." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Could not update default address."),
      });
    }
  };

  const handleDelete = async (addressId) => {
    if (deletingId) return;
    setDeletingId(addressId);
    setFeedback({ type: "", text: "" });
    try {
      const res = await deleteCustomerAddress(addressId);
      const refreshed = await fetchCustomerAddresses();
      onAddressesChange(Array.isArray(refreshed) ? refreshed : []);
      setFeedback({ type: "success", text: res?.message || "Address deleted." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to delete address."),
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="custdash-card" aria-label="Address Management">
      <div className="custdash-card-header">
        <div>
          <h2 className="custdash-card-title">My Addresses</h2>
          <p className="custdash-card-sub">
            Manage your saved home or work locations for doorstep services.
          </p>
        </div>
        {!showForm && (
          <button type="button" className="custdash-btn-primary" onClick={openAdd}>
            <Plus size={15} />
            <span>Add Address</span>
          </button>
        )}
      </div>

      {feedback.text && (
        <div className={`custdash-alert ${feedback.type}`} role="status">
          {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {showForm && (
        <form className="custdash-form" onSubmit={handleSave}>
          <div className="custdash-form-grid">
            <div className="custdash-field">
              <label htmlFor="addr-label">Label</label>
              <select
                id="addr-label"
                value={form.label}
                onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="custdash-field">
              <label htmlFor="addr-house">House / Flat Number</label>
              <input
                id="addr-house"
                type="text"
                value={form.houseNumber}
                onChange={(e) => setForm((prev) => ({ ...prev, houseNumber: e.target.value }))}
                required
              />
            </div>
            <div className="custdash-field full">
              <label htmlFor="addr-street">Street / Locality</label>
              <input
                id="addr-street"
                type="text"
                value={form.street}
                onChange={(e) => setForm((prev) => ({ ...prev, street: e.target.value }))}
                required
              />
            </div>
            <div className="custdash-field">
              <label htmlFor="addr-city">City</label>
              <input
                id="addr-city"
                type="text"
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                required
              />
            </div>
            <div className="custdash-field">
              <label htmlFor="addr-state">State</label>
              <input
                id="addr-state"
                type="text"
                value={form.state}
                onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
                required
              />
            </div>
            <div className="custdash-field">
              <label htmlFor="addr-pincode">PIN Code</label>
              <input
                id="addr-pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm((prev) => ({ ...prev, pincode: e.target.value }))}
                required
              />
            </div>
            <div className="custdash-field">
              <label htmlFor="addr-landmark">Landmark (Optional)</label>
              <input
                id="addr-landmark"
                type="text"
                value={form.landmark}
                onChange={(e) => setForm((prev) => ({ ...prev, landmark: e.target.value }))}
              />
            </div>
          </div>

          <label className="custdash-checkbox">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((prev) => ({ ...prev, isDefault: e.target.checked }))}
            />
            <span>Set as default service address</span>
          </label>

          <div className="custdash-form-actions">
            <button type="submit" className="custdash-btn-primary" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update Address" : "Save Address"}
            </button>
            <button
              type="button"
              className="custdash-btn-secondary"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="custdash-empty">Loading saved addresses...</div>
      ) : addresses.length === 0 ? (
        <div className="custdash-empty">
          No addresses saved yet. Add your first service address to speed up future bookings.
        </div>
      ) : (
        <div className="custdash-address-list">
          {addresses.map((addr) => (
            <article
              key={addr._id}
              className={`custdash-address-card ${addr.isDefault ? "is-default" : ""}`}
            >
              <div>
                <div className="custdash-address-top">
                  <span className="custdash-address-label">{addr.label || "Home"}</span>
                  {addr.isDefault && <span className="custdash-pill default">Default</span>}
                </div>
                <p className="custdash-address-lines" style={{ marginTop: 8 }}>
                  {addr.houseNumber}, {addr.street}
                  {addr.landmark ? `, Near ${addr.landmark}` : ""}
                  <br />
                  {addr.city}, {addr.state} — {addr.pincode}
                </p>
              </div>

              <div className="custdash-address-actions">
                <button
                  type="button"
                  className="custdash-btn-secondary"
                  onClick={() => openEdit(addr)}
                >
                  <Edit3 size={13} />
                  <span>Edit</span>
                </button>
                {!addr.isDefault && (
                  <button
                    type="button"
                    className="custdash-btn-secondary"
                    onClick={() => handleSetDefault(addr)}
                  >
                    Set Default
                  </button>
                )}
                <button
                  type="button"
                  className="custdash-btn-danger"
                  onClick={() => handleDelete(addr._id)}
                  disabled={deletingId === addr._id}
                >
                  <Trash2 size={13} />
                  <span>{deletingId === addr._id ? "Deleting..." : "Delete"}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
