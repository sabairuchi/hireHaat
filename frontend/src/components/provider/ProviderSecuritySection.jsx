import { useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { requestPasswordReset } from "../../services/authService";

export default function ProviderSecuritySection({ user, profile }) {
  const [resetSending, setResetSending] = useState(false);
  const [resetFeedback, setResetFeedback] = useState({ type: "", text: "" });

  const handleRequestPasswordReset = async () => {
    if (resetSending || !user?.email) return;
    setResetSending(true);
    setResetFeedback({ type: "", text: "" });
    try {
      const res = await requestPasswordReset(user.email);
      setResetFeedback({
        type: "success",
        text:
          res?.message ||
          "If an account exists for this email, a password reset link has been sent.",
      });
    } catch (error) {
      setResetFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to send password reset link."),
      });
    } finally {
      setResetSending(false);
    }
  };

  return (
    <section className="pdash-card" aria-label="Account Settings">
      <div className="pdash-card-header">
        <div>
          <h2 className="pdash-card-title">Account Information &amp; Security</h2>
          <p className="pdash-card-sub">
            Review your partner account details, verification standing, and password reset.
          </p>
        </div>
      </div>

      {resetFeedback.text && (
        <div className={`pdash-alert ${resetFeedback.type}`} role="status">
          {resetFeedback.type === "success" ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span>{resetFeedback.text}</span>
        </div>
      )}

      <div className="pdash-info-grid">
        <div className="pdash-info-box">
          <span className="pdash-info-label">Account Email</span>
          <span className="pdash-info-value">{user?.email || "—"}</span>
        </div>
        <div className="pdash-info-box">
          <span className="pdash-info-label">Account Role</span>
          <span className="pdash-info-value" style={{ textTransform: "capitalize" }}>
            {user?.role || "provider"}
          </span>
        </div>
        <div className="pdash-info-box">
          <span className="pdash-info-label">Account Status</span>
          <span className="pdash-info-value" style={{ textTransform: "capitalize" }}>
            {user?.accountStatus || "active"}
          </span>
        </div>
        <div className="pdash-info-box">
          <span className="pdash-info-label">Verification Status</span>
          <span className="pdash-info-value" style={{ textTransform: "capitalize" }}>
            {profile?.verificationStatus || "draft"}
          </span>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
          padding: "14px 16px",
          borderRadius: 12,
          background: "#fafafa",
          border: "1px solid #e5e7eb",
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#111111" }}>Password Reset</div>
          <div style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>
            Send a password reset link to {user?.email || "your registered email"}.
          </div>
        </div>
        <button
          type="button"
          className="pdash-btn-secondary"
          onClick={handleRequestPasswordReset}
          disabled={resetSending || !user?.email}
        >
          {resetSending ? "Sending..." : "Send Reset Link"}
        </button>
      </div>
    </section>
  );
}
