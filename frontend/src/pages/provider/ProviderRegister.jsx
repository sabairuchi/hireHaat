import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  User,
} from "lucide-react";
import PasswordInput from "../../components/auth/PasswordInput";
import { extractApiErrorMessage } from "../../services/apiClient";
import { registerProvider } from "../../services/authService";
import { validateRegistrationFields } from "../../utils/authValidation";
import ProviderAuthLayout from "./ProviderAuthLayout";
import "../customer/CustomerAuth.css";

export default function ProviderRegister() {
  const navigate = useNavigate();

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
  const [registrationResult, setRegistrationResult] = useState(null);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    const errors = validateRegistrationFields(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const response = await registerProvider({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });

      setRegistrationResult({
        user: response?.data?.user || { fullName: form.fullName.trim() },
        message:
          response?.message ||
          "Provider account created. Submit required documents for verification.",
      });
    } catch (error) {
      setSubmitError(
        extractApiErrorMessage(
          error,
          "Provider registration failed. Please review your details and try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProviderAuthLayout
      kicker="Partner Onboarding"
      title="Become a HireHaat Partner"
      subtitle="Create your professional account to connect with customers near you."
    >
      {registrationResult ? (
        <div className="auth-success-card" role="status">
          <div className="auth-success-icon">
            <CheckCircle2 size={28} />
          </div>
          <h2>Provider account created</h2>
          <p>
            Welcome, <strong>{registrationResult.user.fullName}</strong>.{" "}
            {registrationResult.message}
          </p>
          <p style={{ marginTop: 8, fontSize: 13, color: "#52525b" }}>
            Verification status: <strong>Pending document submission (Draft)</strong>. Please sign
            in to continue your partner onboarding.
          </p>
          <button
            type="button"
            className="pa-submit-btn"
            style={{ marginTop: 18 }}
            onClick={() =>
              navigate("/provider/login", {
                replace: true,
                state: {
                  registeredMessage: registrationResult.message,
                },
              })
            }
          >
            <span>Continue to Provider Login</span>
            <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <>
          {submitError && (
            <div className="pa-notice error" role="alert">
              <AlertCircle size={18} />
              <span>{submitError}</span>
            </div>
          )}

          <form className="pa-form" onSubmit={handleSubmit} noValidate>
            <div className="pa-two-col">
              <div className="auth-field-group">
                <label htmlFor="provider-reg-name" className="auth-label">
                  Full Name
                </label>
                <div className="auth-input-shell">
                  <User size={17} className="auth-input-icon" aria-hidden="true" />
                  <input
                    id="provider-reg-name"
                    type="text"
                    name="fullName"
                    autoComplete="name"
                    placeholder="Rajesh Kumar"
                    className={`auth-input ${fieldErrors.fullName ? "has-error" : ""}`}
                    value={form.fullName}
                    onChange={(e) => handleFieldChange("fullName", e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    required
                  />
                </div>
                {fieldErrors.fullName && (
                  <p className="auth-field-error" role="alert">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>

              <div className="auth-field-group">
                <label htmlFor="provider-reg-phone" className="auth-label">
                  Phone Number
                </label>
                <div className="auth-input-shell">
                  <Phone size={17} className="auth-input-icon" aria-hidden="true" />
                  <input
                    id="provider-reg-phone"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="+919876543210"
                    className={`auth-input ${fieldErrors.phone ? "has-error" : ""}`}
                    value={form.phone}
                    onChange={(e) => handleFieldChange("phone", e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    required
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="auth-field-error" role="alert">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="provider-reg-email" className="auth-label">
                Email Address
              </label>
              <div className="auth-input-shell">
                <Mail size={17} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="provider-reg-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="partner@example.com"
                  className={`auth-input ${fieldErrors.email ? "has-error" : ""}`}
                  value={form.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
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
              id="provider-reg-password"
              name="password"
              label="Password"
              value={form.password}
              onChange={(e) => handleFieldChange("password", e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              error={fieldErrors.password}
              hint="Must be 8–128 characters."
              disabled={isSubmitting}
            />

            <PasswordInput
              id="provider-reg-confirm-password"
              name="confirmPassword"
              label="Confirm Password"
              value={form.confirmPassword}
              onChange={(e) => handleFieldChange("confirmPassword", e.target.value)}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              error={fieldErrors.confirmPassword}
              disabled={isSubmitting}
            />

            <button type="submit" className="pa-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="auth-spin" />
                  <span>Creating Provider Account...</span>
                </>
              ) : (
                <>
                  <span>Create Provider Account</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="pa-divider" />

          <div className="pa-utility-row" style={{ marginTop: 0 }}>
            <p className="pa-footer-row" style={{ textAlign: "left" }}>
              Already a partner?{" "}
              <Link to="/provider/login" className="auth-switch-link">
                Login
              </Link>
            </p>
            <Link to="/login" className="pa-customer-pill">
              Customer Login
            </Link>
          </div>
        </>
      )}
    </ProviderAuthLayout>
  );
}
