import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  adminChangePassword,
  adminFetchProfile,
  adminUpdateProfile,
} from "../../services/adminExpansionService";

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

export default function AdminSettingsManager() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: "", text: "" });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState({ type: "", text: "" });

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    adminFetchProfile()
      .then((data) => {
        if (!active || !data) return;
        setProfile(data);
        setFullName(data.fullName || "");
        setPhone(data.phone || "");
      })
      .catch((error) => {
        if (!active) return;
        setProfileFeedback({
          type: "error",
          text: extractApiErrorMessage(error, "Unable to load admin profile."),
        });
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (profileSaving) return;

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    if (trimmedName.length < 2) {
      setProfileFeedback({
        type: "error",
        text: "Full name must be at least 2 characters.",
      });
      return;
    }
    if (!/^\+?[0-9]{7,15}$/.test(trimmedPhone)) {
      setProfileFeedback({
        type: "error",
        text: "Phone number must contain 7–15 digits (optional + prefix).",
      });
      return;
    }

    setProfileSaving(true);
    setProfileFeedback({ type: "", text: "" });
    try {
      const res = await adminUpdateProfile({
        fullName: trimmedName,
        phone: trimmedPhone,
      });
      if (res?.data) {
        setProfile(res.data);
      }
      setProfileFeedback({
        type: "success",
        text: res?.message || "Admin profile updated successfully.",
      });
    } catch (error) {
      setProfileFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update profile."),
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordSaving) return;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "Please fill in all password fields.",
      });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordFeedback({
        type: "error",
        text: "New password must be between 8 and 128 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }

    setPasswordSaving(true);
    setPasswordFeedback({ type: "", text: "" });
    try {
      const res = await adminChangePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        text: res?.message || "Password updated successfully.",
      });
    } catch (error) {
      setPasswordFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update password."),
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/admin/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="adash-header">
        <div>
          <h1 className="adash-title">Admin Settings</h1>
          <p className="adash-subtitle">
            Manage your administrator profile, account password, and active console session.
          </p>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 20,
        }}
      >
        {/* A. Admin Profile */}
        <section className="cd-card" aria-label="Admin Profile">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <User size={18} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Admin Profile</h2>
          </div>

          {profileFeedback.text && (
            <div
              className={`auth-banner ${
                profileFeedback.type === "error"
                  ? "auth-banner-error"
                  : "auth-banner-success"
              }`}
              role="status"
              style={{ marginBottom: 14 }}
            >
              {profileFeedback.type === "error" ? (
                <AlertCircle size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
              <span>{profileFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="adash-field">
              <label htmlFor="admin-full-name">Full Name</label>
              <input
                id="admin-full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={profileLoading}
                required
                maxLength={100}
              />
            </div>

            <div className="adash-field">
              <label htmlFor="admin-email">Email Address</label>
              <input
                id="admin-email"
                type="email"
                value={profile?.email || user?.email || ""}
                disabled
                readOnly
              />
            </div>

            <div className="adash-field">
              <label htmlFor="admin-phone">Phone Number</label>
              <input
                id="admin-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={profileLoading}
                required
                maxLength={20}
              />
            </div>

            <div>
              <button
                type="submit"
                className="adash-btn-yellow"
                disabled={profileLoading || profileSaving}
              >
                {profileSaving ? "Saving Profile..." : "Save Profile Changes"}
              </button>
            </div>
          </form>
        </section>

        {/* B. Account Security */}
        <section className="cd-card" aria-label="Account Security">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <KeyRound size={18} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Account Security</h2>
          </div>

          {passwordFeedback.text && (
            <div
              className={`auth-banner ${
                passwordFeedback.type === "error"
                  ? "auth-banner-error"
                  : "auth-banner-success"
              }`}
              role="status"
              style={{ marginBottom: 14 }}
            >
              {passwordFeedback.type === "error" ? (
                <AlertCircle size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
              <span>{passwordFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="adash-field">
              <label htmlFor="admin-curr-pw">Current Password</label>
              <input
                id="admin-curr-pw"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="adash-field">
              <label htmlFor="admin-new-pw">New Password</label>
              <input
                id="admin-new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
              />
            </div>

            <div className="adash-field">
              <label htmlFor="admin-confirm-pw">Confirm New Password</label>
              <input
                id="admin-confirm-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
              />
            </div>

            <div>
              <button
                type="submit"
                className="adash-btn-yellow"
                disabled={passwordSaving}
              >
                {passwordSaving ? "Updating Password..." : "Update Password"}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* C. Session Management */}
      <section className="cd-card" aria-label="Session Management">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <ShieldCheck size={18} />
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Session Management</h2>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: "#52525b" }}>
              Signed in as <strong>{profile?.email || user?.email}</strong> (Role:{" "}
              <strong style={{ textTransform: "capitalize" }}>{profile?.role || user?.role || "admin"}</strong>)
              {" • "}Last login: {formatDateTime(profile?.lastLogin)}
            </p>
          </div>

          <button
            type="button"
            className="adash-btn-danger"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={15} />
            <span>{isLoggingOut ? "Signing out..." : "Log Out Securely"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
