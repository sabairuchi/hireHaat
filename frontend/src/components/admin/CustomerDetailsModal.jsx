import { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { adminFetchCustomerDetails } from "../../services/adminCustomerService";

function formatDateTime(value) {
  if (!value) return "Not recorded";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Not recorded";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function statusClass(status) {
  if (status === "active") return "published";
  if (status === "suspended") return "pending";
  return "hidden";
}

export default function CustomerDetailsModal({
  customer,
  currentAdminId,
  onClose,
  onRequestStatusChange,
}) {
  const [details, setDetails] = useState(customer);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    adminFetchCustomerDetails(customer._id)
      .then((data) => {
        if (!active) return;
        if (data) setDetails(data);
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          extractApiErrorMessage(error, "Unable to refresh customer details.")
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer._id]);

  const isSelf =
    currentAdminId && String(details?._id) === String(currentAdminId);
  const addresses = Array.isArray(details?.addresses) ? details.addresses : [];

  return (
    <div className="adash-modal-backdrop" role="dialog" aria-modal="true" aria-label="Customer Details">
      <div className="adash-modal" style={{ maxWidth: 640 }}>
        <div className="adash-modal-head">
          <h2>Customer Details</h2>
          <button
            type="button"
            className="adash-btn-secondary"
            onClick={onClose}
            aria-label="Close customer details"
          >
            <X size={16} />
          </button>
        </div>

        <div className="adash-modal-body" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {loadError && (
            <div className="auth-banner auth-banner-error" role="alert">
              <AlertCircle size={16} />
              <span>{loadError}</span>
            </div>
          )}

          {/* Header Summary */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            {details?.profilePhoto ? (
              <img
                src={details.profilePhoto}
                alt={details.fullName}
                className="adash-avatar"
                style={{ width: 64, height: 64, borderRadius: 16 }}
              />
            ) : (
              <div
                className="adash-avatar"
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  fontSize: 20,
                  background: "#fef08a",
                  borderColor: "#facc15",
                }}
              >
                {getInitials(details?.fullName)}
              </div>
            )}

            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#111111" }}>
                  {details?.fullName || "—"}
                </h3>
                <span className={`adash-status ${statusClass(details?.accountStatus)}`}>
                  {details?.accountStatus || "active"}
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#71717a" }}>
                Customer ID: {details?._id}
              </p>
            </div>
          </div>

          {/* Core Info Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 12,
            }}
          >
            <div className="cd-detail-item">
              <span className="cd-detail-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Mail size={13} /> Email
              </span>
              <span className="cd-detail-value" style={{ wordBreak: "break-word" }}>
                {details?.email || "—"}
              </span>
              <span style={{ fontSize: 11.5, color: details?.isEmailVerified ? "#15803d" : "#71717a", fontWeight: 600 }}>
                {details?.isEmailVerified ? "Email verified" : "Email not verified"}
              </span>
            </div>

            <div className="cd-detail-item">
              <span className="cd-detail-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Phone size={13} /> Phone
              </span>
              <span className="cd-detail-value">{details?.phone || "—"}</span>
            </div>

            <div className="cd-detail-item">
              <span className="cd-detail-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Calendar size={13} /> Registration Date
              </span>
              <span className="cd-detail-value">{formatDateTime(details?.createdAt)}</span>
            </div>

            <div className="cd-detail-item">
              <span className="cd-detail-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Clock size={13} /> Last Login
              </span>
              <span className="cd-detail-value">
                {details?.lastLogin ? formatDateTime(details.lastLogin) : "Not recorded"}
              </span>
            </div>
          </div>

          {/* Saved Addresses */}
          <div>
            <h4
              style={{
                margin: "0 0 10px",
                fontSize: 13,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                color: "#52525b",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <MapPin size={14} />
              <span>Saved Addresses ({addresses.length})</span>
            </h4>

            {loading && addresses.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5, color: "#71717a" }}>
                Loading saved addresses...
              </p>
            ) : addresses.length === 0 ? (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "#fafafa",
                  border: "1px solid #e4e4e7",
                  fontSize: 13.5,
                  color: "#71717a",
                }}
              >
                No saved addresses on file for this customer.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {addresses.map((addr, idx) => (
                  <div
                    key={addr._id || idx}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 10,
                      background: "#fafafa",
                      border: "1px solid #e4e4e7",
                      fontSize: 13.5,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <strong style={{ color: "#111111" }}>{addr.label || "Address"}</strong>
                      {addr.isDefault && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "#fef08a",
                            color: "#854d0e",
                          }}
                        >
                          Default
                        </span>
                      )}
                    </div>
                    <div style={{ color: "#3f3f46", lineHeight: 1.45 }}>
                      {[addr.houseNumber, addr.street, addr.landmark, addr.city, addr.state, addr.pincode]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="adash-modal-foot" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!isSelf && details?.accountStatus !== "active" && (
              <button
                type="button"
                className="adash-btn-yellow"
                onClick={() => onRequestStatusChange(details, "active")}
              >
                <UserCheck size={15} />
                <span>Activate</span>
              </button>
            )}
            {!isSelf && details?.accountStatus !== "suspended" && (
              <button
                type="button"
                className="adash-btn-secondary"
                onClick={() => onRequestStatusChange(details, "suspended")}
              >
                <ShieldAlert size={15} />
                <span>Suspend</span>
              </button>
            )}
            {!isSelf && details?.accountStatus !== "deactivated" && (
              <button
                type="button"
                className="adash-btn-danger"
                onClick={() => onRequestStatusChange(details, "deactivated")}
              >
                <UserX size={15} />
                <span>Deactivate</span>
              </button>
            )}
          </div>

          <button type="button" className="adash-btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
