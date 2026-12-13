import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail, X } from "lucide-react";
import PasswordInput from "../../components/auth/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { extractApiErrorMessage } from "../../services/apiClient";
import { requestPasswordReset } from "../../services/authService";
import { validateEmailAddress, validateLoginFields } from "../../utils/authValidation";
import ProviderAuthLayout from "./ProviderAuthLayout";
import "../customer/CustomerAuth.css";

export default function ProviderLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginAsProvider, sessionNotice, clearSessionNotice } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);

  const registrationBanner = location.state?.registeredMessage || "";
  const redirectTarget = location.state?.from || "/provider/dashboard";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    clearSessionNotice();

    const errors = validateLoginFields({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await loginAsProvider({ email, password });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      if (error.code === "ROLE_MISMATCH") {
        setSubmitError(error.message);
      } else {
        setSubmitError(
          extractApiErrorMessage(
            error,
            "Unable to sign in. Please check your provider credentials."
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (isSendingReset) return;

    setForgotError("");
    setForgotMessage("");
    const emailError = validateEmailAddress(forgotEmail);
    if (emailError) {
      setForgotError(emailError);
      return;
    }

    setIsSendingReset(true);
    try {
      const res = await requestPasswordReset(forgotEmail.trim());
      setForgotMessage(
        res?.message ||
          "If an account exists for this email, a password reset link has been sent."
      );
    } catch (error) {
      setForgotError(
        extractApiErrorMessage(error, "Unable to send reset link. Please try again.")
      );
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <ProviderAuthLayout
      kicker="Partner Sign In"
      title="Welcome Back, Partner!"
      subtitle="Sign in to manage your HireHaat professional account."
    >
      {registrationBanner && (
        <div className="pa-notice success" role="status">
          <CheckCircle2 size={18} />
          <span>{registrationBanner}</span>
        </div>
      )}

      {sessionNotice && !submitError && (
        <div className="pa-notice warn" role="status">
          <AlertCircle size={18} />
          <span>{sessionNotice}</span>
        </div>
      )}

      {submitError && (
        <div className="pa-notice error" role="alert">
          <AlertCircle size={18} />
          <span>{submitError}</span>
        </div>
      )}

      <form className="pa-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field-group">
          <label htmlFor="provider-login-email" className="auth-label">
            Email Address
          </label>
          <div className="auth-input-shell">
            <Mail size={17} className="auth-input-icon" aria-hidden="true" />
            <input
              id="provider-login-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="partner@example.com"
              className={`auth-input ${fieldErrors.email ? "has-error" : ""}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: "" }));
                }
              }}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.email)}
              required
            />
          </div>
          {fieldErrors.email && (
            <p className="auth-field-error" role="alert">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <PasswordInput
          id="provider-login-password"
          name="password"
          label="Password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: "" }));
            }
          }}
          placeholder="Enter your password"
          autoComplete="current-password"
          error={fieldErrors.password}
          disabled={isSubmitting}
        />

        <div className="pa-utility-row">
          <Link
            to="/forgot-password"
            state={{ portal: "provider", email: email.trim() }}
            className="auth-text-link"
            style={{ textDecoration: "none" }}
          >
            Forgot Password?
          </Link>

          <Link to="/login" className="pa-customer-pill">
            Customer Login
          </Link>
        </div>

        <button type="submit" className="pa-submit-btn" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="auth-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Login as Provider</span>
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      {forgotOpen && (
        <section className="auth-forgot-card" aria-label="Reset Password">
          <div className="auth-forgot-head">
            <h3>Reset your password</h3>
            <button
              type="button"
              className="auth-forgot-close"
              onClick={() => setForgotOpen(false)}
              aria-label="Close password reset panel"
            >
              <X size={16} />
            </button>
          </div>
          <p className="auth-forgot-desc">
            Enter your registered partner email and we&apos;ll send you a reset link.
          </p>

          <form onSubmit={handleForgotSubmit} className="auth-forgot-form" noValidate>
            <input
              type="email"
              className="auth-input auth-input-plain"
              placeholder="partner@example.com"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              disabled={isSendingReset}
            />
            <button
              type="submit"
              className="auth-secondary-btn"
              disabled={isSendingReset}
            >
              {isSendingReset ? "Sending..." : "Send Link"}
            </button>
          </form>

          {forgotError && (
            <p className="auth-field-error" role="alert">
              {forgotError}
            </p>
          )}
          {forgotMessage && (
            <p className="auth-forgot-success" role="status">
              {forgotMessage}
            </p>
          )}
        </section>
      )}

      <div className="pa-divider" />

      <p className="pa-footer-row">
        New to HireHaat Partners?{" "}
        <Link to="/provider/register" className="auth-switch-link">
          Register as Provider
        </Link>
      </p>
    </ProviderAuthLayout>
  );
}
