import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail, X } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import PasswordInput from "../../components/auth/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { extractApiErrorMessage } from "../../services/apiClient";
import { requestPasswordReset } from "../../services/authService";
import "./CustomerAuth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CustomerLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, sessionNotice, clearSessionNotice } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot password inline state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);

  const registrationBanner = location.state?.registeredMessage || "";
  const rawFrom = location.state?.from;
  const redirectTarget =
    typeof rawFrom === "string" && rawFrom.startsWith("/") && !rawFrom.startsWith("//")
      ? rawFrom
      : "/customer/dashboard";

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail) || trimmedEmail.length > 254) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length > 128) {
      errors.password = "Password must be at most 128 characters.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    clearSessionNotice();

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      if (error.code === "ROLE_MISMATCH") {
        setSubmitError(error.message);
      } else {
        setSubmitError(
          extractApiErrorMessage(
            error,
            "Unable to sign in. Please check your credentials."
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
    const trimmed = forgotEmail.trim();

    if (!trimmed || !EMAIL_REGEX.test(trimmed) || trimmed.length > 254) {
      setForgotError("Please enter a valid email address.");
      return;
    }

    setIsSendingReset(true);
    try {
      const res = await requestPasswordReset(trimmed);
      setForgotMessage(
        res?.message ||
          "If an account exists for this email, a password reset link has been sent."
      );
    } catch (error) {
      setForgotError(
        extractApiErrorMessage(error, "Unable to process password reset request.")
      );
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your HireHaat customer account to manage bookings and saved addresses."
      visualTag="CUSTOMER PORTAL"
      visualHeading="Your home services, just a tap away."
      visualDescription="Access trusted technicians, cleaners, and tutors with transparent pricing and real-time updates."
    >
      {registrationBanner && (
        <div className="auth-alert success" role="status">
          <CheckCircle2 size={17} className="auth-alert-icon" />
          <span>{registrationBanner}</span>
        </div>
      )}

      {sessionNotice && (
        <div className="auth-alert info" role="status">
          <AlertCircle size={17} className="auth-alert-icon" />
          <span>{sessionNotice}</span>
        </div>
      )}

      {submitError && (
        <div className="auth-alert error" role="alert">
          <AlertCircle size={17} className="auth-alert-icon" />
          <span>{submitError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {/* Email Address */}
        <div className="auth-field">
          <label htmlFor="customer-login-email" className="auth-label">
            Email Address
          </label>
          <div
            className={`auth-input-shell ${fieldErrors.email ? "has-error" : ""}`}
          >
            <Mail size={16} className="auth-input-icon" aria-hidden="true" />
            <input
              id="customer-login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: "" }));
                }
              }}
              placeholder="you@example.com"
              autoComplete="email"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.email)}
              className="auth-input"
            />
          </div>
          {fieldErrors.email && (
            <p className="auth-field-error" role="alert">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password + Forgot Password link */}
        <div>
          <div className="auth-label-row" style={{ marginBottom: "6px" }}>
            <label htmlFor="customer-login-password" className="auth-label">
              Password
            </label>
            <Link
              to="/forgot-password"
              state={{ portal: "customer", email: email.trim() }}
              className="auth-inline-link-btn"
              style={{ textDecoration: "none" }}
            >
              Forgot Password?
            </Link>
          </div>

          <PasswordInput
            id="customer-login-password"
            label=""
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
        </div>

        <button
          type="submit"
          className="auth-submit-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="auth-spinner" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Login</span>
              <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      {/* Inline Forgot Password Panel */}
      {forgotOpen && (
        <div className="auth-forgot-panel" aria-label="Reset Password">
          <div className="auth-forgot-header">
            <h3>Reset your password</h3>
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setForgotOpen(false)}
              aria-label="Close password reset"
            >
              <X size={16} />
            </button>
          </div>

          {forgotError && (
            <p className="auth-field-error" style={{ marginBottom: "8px" }}>
              {forgotError}
            </p>
          )}
          {forgotMessage && (
            <div className="auth-alert success" style={{ marginBottom: "8px" }}>
              <CheckCircle2 size={16} className="auth-alert-icon" />
              <span>{forgotMessage}</span>
            </div>
          )}

          <form className="auth-forgot-row" onSubmit={handleForgotSubmit}>
            <div className="auth-input-shell" style={{ flex: 1, height: "40px" }}>
              <input
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Enter registered email"
                className="auth-input"
                disabled={isSendingReset}
              />
            </div>
            <button
              type="submit"
              className="auth-forgot-submit"
              disabled={isSendingReset}
            >
              {isSendingReset ? "Sending..." : "Send Link"}
            </button>
          </form>
        </div>
      )}

      <p className="auth-switch-prompt">
        Don&apos;t have an account?{" "}
        <Link to="/register" state={location.state} className="auth-switch-link">
          Register
        </Link>
      </p>
    </AuthLayout>
  );
}
