import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  User,
} from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import PasswordInput from "../../components/auth/PasswordInput";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  registerCustomer,
  resendVerificationEmail,
  verifyEmailCode,
} from "../../services/authService";
import "./CustomerAuth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9]{7,15}$/;

export default function CustomerRegister() {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdUser, setCreatedUser] = useState(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpFeedback, setOtpFeedback] = useState({ type: "", text: "" });

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    if (!createdUser?.email || otpBusy) return;
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpFeedback({ type: "error", text: "Please enter the 6-digit verification code." });
      return;
    }
    setOtpBusy(true);
    setOtpFeedback({ type: "", text: "" });
    try {
      const res = await verifyEmailCode({ email: createdUser.email, code: otpCode.trim() });
      setCreatedUser((prev) => ({ ...prev, isEmailVerified: true }));
      setOtpFeedback({ type: "success", text: res?.message || "Email verified successfully!" });
    } catch (err) {
      setOtpFeedback({
        type: "error",
        text: extractApiErrorMessage(err, "Invalid or expired verification code."),
      });
    } finally {
      setOtpBusy(false);
    }
  };

  const handleResendCode = async () => {
    if (!createdUser?.email || otpBusy) return;
    setOtpBusy(true);
    setOtpFeedback({ type: "", text: "" });
    try {
      const res = await resendVerificationEmail(createdUser.email);
      setOtpFeedback({
        type: "success",
        text: res?.message || "A new 6-digit verification code has been sent to your email.",
      });
    } catch (err) {
      setOtpFeedback({
        type: "error",
        text: extractApiErrorMessage(err, "Unable to resend verification code."),
      });
    } finally {
      setOtpBusy(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  // Validate against exact backend rules in authControllers.js
  const validateForm = () => {
    const errors = {};
    const trimmedName = form.fullName.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPhone = form.phone.trim();

    if (!trimmedName) {
      errors.fullName = "Full name is required.";
    } else if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.fullName = "Full name must be between 2 and 100 characters.";
    }

    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail) || trimmedEmail.length > 254) {
      errors.email = "Please enter a valid email address.";
    }

    if (!trimmedPhone) {
      errors.phone = "Phone number is required.";
    } else if (!PHONE_REGEX.test(trimmedPhone)) {
      errors.phone = "Enter 7–15 digits (optional leading +).";
    }

    if (!form.password) {
      errors.password = "Password is required.";
    } else if (form.password.length < 8 || form.password.length > 128) {
      errors.password = "Password must be between 8 and 128 characters.";
    }

    if (!form.confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (form.confirmPassword !== form.password) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const response = await registerCustomer({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });

      const user = response?.data?.user;
      setCreatedUser(user || { fullName: form.fullName.trim(), isEmailVerified: false });
    } catch (error) {
      setSubmitError(
        extractApiErrorMessage(
          error,
          "Registration failed. Please review your details and try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join HireHaat as a customer to book verified home and lifestyle professionals."
      visualTag="CUSTOMER REGISTRATION"
      visualHeading="Book trusted services in minutes."
      visualDescription="Create your HireHaat account for faster scheduling, transparent pricing, and reliable support."
    >
      {createdUser ? (
        <div className="auth-success-box" role="status">
          <div className="auth-success-badge">
            <CheckCircle2 size={24} />
          </div>
          <h2>{createdUser.isEmailVerified ? "Email verified!" : "Verify your email"}</h2>
          <p>
            Welcome to HireHaat, <strong>{createdUser.fullName}</strong>.
            {createdUser.isEmailVerified
              ? " Your email address has been verified. You can now sign in."
              : ` We sent a 6-digit verification code to ${createdUser.email}. Enter it below to verify your account (expires in 15 minutes).`}
          </p>

          {!createdUser.isEmailVerified && (
            <form onSubmit={handleVerifyCode} style={{ width: "100%", display: "grid", gap: 10, marginTop: 12 }}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                style={{
                  width: "100%",
                  textAlign: "center",
                  letterSpacing: 6,
                  fontSize: 20,
                  fontWeight: 800,
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1.5px solid #d4d4d8",
                  boxSizing: "border-box",
                }}
              />
              {otpFeedback.text && (
                <div
                  className={`auth-alert ${otpFeedback.type === "error" ? "error" : "success"}`}
                  role="status"
                >
                  <span>{otpFeedback.text}</span>
                </div>
              )}
              <button type="submit" className="auth-submit-btn" disabled={otpBusy}>
                <span>{otpBusy ? "Verifying..." : "Verify Email Code"}</span>
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                onClick={handleResendCode}
                disabled={otpBusy}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#52525b",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Resend 6-digit code
              </button>
            </form>
          )}

          <button
            type="button"
            className="auth-submit-btn"
            style={!createdUser.isEmailVerified ? { marginTop: 10, background: "#111111", color: "#ffffff" } : undefined}
            onClick={() =>
              navigate("/login", {
                state: {
                  ...(location.state || {}),
                  registeredMessage: createdUser.isEmailVerified
                    ? "Email verified! Please sign in to continue."
                    : "Customer account created successfully. Please log in.",
                },
              })
            }
          >
            <span>{createdUser.isEmailVerified ? "Proceed to Login" : "Skip & Proceed to Login"}</span>
            <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <>
          {submitError && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={17} className="auth-alert-icon" />
              <span>{submitError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <div className="auth-field">
              <label htmlFor="customer-reg-name" className="auth-label">
                Full Name
              </label>
              <div
                className={`auth-input-shell ${
                  fieldErrors.fullName ? "has-error" : ""
                }`}
              >
                <User size={16} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="customer-reg-name"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => handleFieldChange("fullName", e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  className="auth-input"
                />
              </div>
              {fieldErrors.fullName && (
                <p className="auth-field-error" role="alert">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            {/* Email Address */}
            <div className="auth-field">
              <label htmlFor="customer-reg-email" className="auth-label">
                Email Address
              </label>
              <div
                className={`auth-input-shell ${
                  fieldErrors.email ? "has-error" : ""
                }`}
              >
                <Mail size={16} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="customer-reg-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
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

            {/* Phone Number */}
            <div className="auth-field">
              <label htmlFor="customer-reg-phone" className="auth-label">
                Phone Number
              </label>
              <div
                className={`auth-input-shell ${
                  fieldErrors.phone ? "has-error" : ""
                }`}
              >
                <Phone size={16} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="customer-reg-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  placeholder="+919876543210"
                  autoComplete="tel"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className="auth-input"
                />
              </div>
              {fieldErrors.phone && (
                <p className="auth-field-error" role="alert">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            {/* Password */}
            <PasswordInput
              id="customer-reg-password"
              label="Password"
              value={form.password}
              onChange={(e) => handleFieldChange("password", e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              hint="Must be 8–128 characters."
              error={fieldErrors.password}
              disabled={isSubmitting}
            />

            {/* Confirm Password */}
            <PasswordInput
              id="customer-reg-confirm-password"
              label="Confirm Password"
              value={form.confirmPassword}
              onChange={(e) =>
                handleFieldChange("confirmPassword", e.target.value)
              }
              placeholder="Re-enter your password"
              autoComplete="new-password"
              error={fieldErrors.confirmPassword}
              disabled={isSubmitting}
            />

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="auth-spinner" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Customer Account</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <p className="auth-switch-prompt">
            Already have an account?{" "}
            <Link to="/login" state={location.state} className="auth-switch-link">
              Login
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
