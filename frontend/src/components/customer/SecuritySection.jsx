import { useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { extractApiErrorMessage } from "../../services/apiClient";
import { requestPasswordReset } from "../../services/authService";

export default function SecuritySection({ user }) {
  const [resetSending, setResetSending] = useState(false);
  const [resetFeedback, setResetFeedback] = useState({ type: "", text: "" });

  const hasVerificationFlag = typeof user?.isEmailVerified === "boolean";
  const verificationLabel = !hasVerificationFlag
    ? "Unavailable after reload"
    : user.isEmailVerified
      ? "Verified"
      : "Not Verified";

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
    <section className="custdash-card" aria-label="Account Security">
      <div className="custdash-card-header">
        <div>
          <h2 className="custdash-card-title">Account Security</h2>
          <p className="custdash-card-sub">
            Review your verification state, account standing, and session controls.
          </p>
        </div>
      </div>

      {resetFeedback.text && (
        <div className={`custdash-alert ${resetFeedback.type}`} role="status">
          {resetFeedback.type === "success" ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span>{resetFeedback.text}</span>
        </div>
      )}

      <div className="custdash-security-row">
        <div>
          <div className="custdash-security-title">Email Verification Status</div>
          <div className="custdash-security-desc">
            {!hasVerificationFlag
              ? "Sign in again to refresh email verification status from the server."
              : user.isEmailVerified
                ? `Your email (${user.email}) is verified.`
                : `Your email (${user?.email || "—"}) is currently not verified.`}
          </div>
        </div>
        <span
          className={`custdash-pill ${
            hasVerificationFlag && user.isEmailVerified ? "verified" : "unverified"
          }`}
        >
          {verificationLabel}
        </span>
      </div>

      <div className="custdash-security-row">
        <div>
          <div className="custdash-security-title">Account Status</div>
          <div className="custdash-security-desc">
            Current standing for your HireHaat customer account.
          </div>
        </div>
        <span className="custdash-pill verified" style={{ textTransform: "capitalize" }}>
          {user?.accountStatus || "active"}
        </span>
      </div>

      <div className="custdash-security-row">
        <div>
          <div className="custdash-security-title">Password Reset</div>
          <div className="custdash-security-desc">
            Request a password reset link to {user?.email || "your registered email"}.
          </div>
        </div>
        <button
          type="button"
          className="custdash-btn-secondary"
          onClick={handleRequestPasswordReset}
          disabled={resetSending || !user?.email}
        >
          {resetSending ? "Sending link..." : "Send Reset Link"}
        </button>
      </div>
    </section>
  );
}
