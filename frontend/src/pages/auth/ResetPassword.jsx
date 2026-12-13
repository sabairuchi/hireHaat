import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import PasswordInput from "../../components/auth/PasswordInput";
import { extractApiErrorMessage } from "../../services/apiClient";
import { resetPassword } from "../../services/authService";
import {
  RESET_TOKEN_REGEX,
  validateResetPasswordFields,
} from "../../utils/authValidation";
import "../customer/CustomerAuth.css";

export default function ResetPassword() {
  const { token = "" } = useParams();
  const isTokenFormatValid = RESET_TOKEN_REGEX.test(token);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [resetRole, setResetRole] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || !isTokenFormatValid) return;

    setSubmitError("");
    const errors = validateResetPasswordFields({ password, confirmPassword });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const res = await resetPassword({ token, password });
      setPassword("");
      setConfirmPassword("");
      setResetRole(res?.data?.role || null);
      setSuccessMessage(
        res?.message || "Password reset successful. Please log in again."
      );
    } catch (error) {
      setSubmitError(
        extractApiErrorMessage(
          error,
          "Unable to reset password. The reset link may be invalid or expired."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Your Password"
      subtitle="Choose a strong new password for your HireHaat account."
      visualTag="PASSWORD RESET"
      visualHeading="Set a new password and sign back in."
      visualDescription="Your reset link is single-use and protected by server-side cryptographic verification."
    >
      {!isTokenFormatValid ? (
        <div className="auth-success-card" role="alert">
          <div
            className="auth-success-icon"
            style={{ background: "#FEE2E2", color: "#B91C1C" }}
          >
            <AlertCircle size={28} />
          </div>
          <h2>Invalid reset link</h2>
          <p>
            This password reset link is malformed or incomplete. Please request a new reset
            link to continue.
          </p>
          <Link
            to="/forgot-password"
            className="auth-submit-btn"
            style={{ textDecoration: "none" }}
          >
            <span>Request New Reset Link</span>
            <ArrowRight size={17} />
          </Link>
        </div>
      ) : successMessage ? (
        <div className="auth-success-card" role="status">
          <div className="auth-success-icon">
            <CheckCircle2 size={28} />
          </div>
          <h2>Password updated</h2>
          <p>{successMessage}</p>
          <Link
            to={
              resetRole === "provider"
                ? "/provider/login"
                : resetRole === "customer"
                  ? "/login"
                  : "/"
            }
            className="auth-submit-btn"
            style={{ textDecoration: "none" }}
          >
            <span>
              {resetRole === "provider"
                ? "Provider Login"
                : resetRole === "customer"
                  ? "Customer Login"
                  : "Back to Home"}
            </span>
            <ArrowRight size={17} />
          </Link>
        </div>
      ) : (
        <>
          {submitError && (
            <div className="auth-banner auth-banner-error" role="alert">
              <AlertCircle size={18} />
              <span>{submitError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <PasswordInput
              id="reset-new-password"
              name="password"
              label="New Password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: "" }));
                }
              }}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              error={fieldErrors.password}
              hint="Must be 8–128 characters."
              disabled={isSubmitting}
            />

            <PasswordInput
              id="reset-confirm-password"
              name="confirmPassword"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                }
              }}
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              error={fieldErrors.confirmPassword}
              disabled={isSubmitting}
            />

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="auth-spin" />
                  <span>Resetting Password...</span>
                </>
              ) : (
                <>
                  <span>Reset Password</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <p className="auth-footer-switch">
            Need a fresh link?{" "}
            <Link to="/forgot-password" className="auth-switch-link">
              Forgot Password
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
