import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import { extractApiErrorMessage } from "../../services/apiClient";
import { requestPasswordReset } from "../../services/authService";
import { validateEmailAddress } from "../../utils/authValidation";
import "../customer/CustomerAuth.css";

export default function ForgotPassword() {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const portal =
    location.state?.portal ||
    (searchParams.get("portal") === "provider" ? "provider" : "customer");
  const isProvider = portal === "provider";

  const [email, setEmail] = useState(location.state?.email || "");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const primaryLoginPath = isProvider ? "/provider/login" : "/login";
  const primaryLoginLabel = isProvider ? "Back to Provider Login" : "Back to Customer Login";
  const secondaryLoginPath = isProvider ? "/login" : "/provider/login";
  const secondaryLoginLabel = isProvider ? "Customer Login" : "Provider Login";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    setSuccessMessage("");

    const emailErr = validateEmailAddress(email);
    setFieldError(emailErr);
    if (emailErr) return;

    setIsSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      setSuccessMessage(
        res?.message ||
          "If an account exists for this email, a password reset link has been sent."
      );
    } catch (error) {
      setSubmitError(
        extractApiErrorMessage(
          error,
          "Unable to process password reset request. Please try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Your Password?"
      subtitle="Enter your registered email address and we'll help you reset your password."
      visualTag="ACCOUNT RECOVERY"
      visualHeading="Get back into your HireHaat account safely."
      visualDescription="Password reset links expire automatically in 15 minutes and can only be used once."
    >
      {successMessage && (
        <div className="auth-banner auth-banner-success" role="status">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {submitError && (
        <div className="auth-banner auth-banner-error" role="alert">
          <AlertCircle size={18} />
          <span>{submitError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field-group">
          <label htmlFor="forgot-email" className="auth-label">
            Email Address
          </label>
          <div className="auth-input-shell">
            <Mail size={17} className="auth-input-icon" aria-hidden="true" />
            <input
              id="forgot-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder={isProvider ? "partner@example.com" : "you@example.com"}
              className={`auth-input ${fieldError ? "has-error" : ""}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldError) setFieldError("");
              }}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldError)}
              required
            />
          </div>
          {fieldError && (
            <p className="auth-field-error" role="alert">
              {fieldError}
            </p>
          )}
        </div>

        <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="auth-spin" />
              <span>Sending Reset Link...</span>
            </>
          ) : (
            <>
              <span>Send Reset Link</span>
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      <div className="auth-row-between" style={{ marginTop: 18 }}>
        <Link
          to={primaryLoginPath}
          className="auth-text-link"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <ArrowLeft size={15} />
          <span>{primaryLoginLabel}</span>
        </Link>

        <Link to={secondaryLoginPath} className="auth-text-link" style={{ fontWeight: 500 }}>
          {secondaryLoginLabel}
        </Link>
      </div>
    </AuthLayout>
  );
}
