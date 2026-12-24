import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  resendVerificationEmail,
  verifyEmailToken,
} from "../../services/authService";
import { RESET_TOKEN_REGEX } from "../../utils/authValidation";
import "../customer/CustomerAuth.css";

export default function VerifyEmail() {
  const { token = "" } = useParams();
  const hasToken = Boolean(token);
  const isTokenFormatValid = hasToken && RESET_TOKEN_REGEX.test(token);

  const [status, setStatus] = useState(() =>
    !hasToken ? "resend" : isTokenFormatValid ? "verifying" : "error"
  );
  const [message, setMessage] = useState(() =>
    !hasToken
      ? ""
      : isTokenFormatValid
        ? "Verifying your email address..."
        : "This verification link is invalid or malformed."
  );

  const [resendEmail, setResendEmail] = useState("");
  const [resendStatus, setResendStatus] = useState({ type: "", text: "" });
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!isTokenFormatValid) return undefined;
    let active = true;

    verifyEmailToken(token)
      .then((res) => {
        if (!active) return;
        setStatus("success");
        setMessage(
          res?.message || "Email address verified successfully. You can now sign in."
        );
      })
      .catch((error) => {
        if (!active) return;
        setStatus("error");
        setMessage(
          extractApiErrorMessage(
            error,
            "This verification link is invalid or has expired."
          )
        );
      });

    return () => {
      active = false;
    };
  }, [token, isTokenFormatValid]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (isResending || !resendEmail.trim()) return;

    setResendStatus({ type: "", text: "" });
    setIsResending(true);
    try {
      const res = await resendVerificationEmail(resendEmail);
      setResendStatus({
        type: "success",
        text:
          res?.message ||
          "If an unverified customer account exists for this email, a new verification link has been sent.",
      });
    } catch (error) {
      setResendStatus({
        type: "error",
        text: extractApiErrorMessage(
          error,
          "Unable to send verification email. Please try again."
        ),
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle="Confirm your email address to complete your HireHaat customer account setup."
      visualTag="EMAIL VERIFICATION"
    >
      {status === "verifying" && (
        <div className="auth-banner auth-banner-info" role="status">
          <Loader2 size={18} className="auth-spin" />
          <span>{message}</span>
        </div>
      )}

      {status === "success" && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="auth-banner auth-banner-success" role="status">
            <CheckCircle2 size={18} />
            <span>{message}</span>
          </div>
          <Link to="/login" className="auth-submit-btn" style={{ textDecoration: "none" }}>
            <span>Proceed to Login</span>
            <ArrowRight size={17} />
          </Link>
        </div>
      )}

      {(status === "error" || status === "resend") && (
        <div style={{ display: "grid", gap: 16 }}>
          {status === "error" && (
            <div className="auth-banner auth-banner-error" role="alert">
              <AlertCircle size={18} />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleResend} className="auth-form">
            <div className="auth-field">
              <label htmlFor="verify-resend-email">Email Address</label>
              <div className="auth-input-wrap">
                <Mail size={16} className="auth-input-icon" />
                <input
                  id="verify-resend-email"
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="Enter your registered email"
                />
              </div>
            </div>

            {resendStatus.text && (
              <div
                className={`auth-banner ${
                  resendStatus.type === "error"
                    ? "auth-banner-error"
                    : "auth-banner-success"
                }`}
                role="status"
              >
                {resendStatus.type === "error" ? (
                  <AlertCircle size={16} />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                <span>{resendStatus.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isResending}
            >
              <span>{isResending ? "Sending..." : "Send Verification Link"}</span>
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-switch-text">
            Already verified?{" "}
            <Link to="/login" className="auth-switch-link">
              Sign In
            </Link>
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
