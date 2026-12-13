import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from "lucide-react";
import PasswordInput from "../../components/auth/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { extractApiErrorMessage } from "../../services/apiClient";
import { validateLoginFields } from "../../utils/authValidation";
import "../customer/CustomerAuth.css";
import "./AdminAuth.css";

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginAsAdmin, sessionNotice, clearSessionNotice } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTarget = location.state?.from || "/admin/dashboard";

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
      await loginAsAdmin({ email, password });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      if (error.code === "ROLE_MISMATCH") {
        setSubmitError(error.message);
      } else {
        setSubmitError(
          extractApiErrorMessage(
            error,
            "Unable to sign in. Please verify your admin credentials."
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="adm-page">
      {/* Left Dark Branded Panel */}
      <aside className="adm-brand-panel" aria-label="HireHaat Admin Governance">
        <div className="adm-top-row">
          <Link to="/" className="adm-logo" aria-label="HireHaat Home">
            <span className="adm-logo-hire">Hire</span>
            <span className="adm-logo-haat">Haat</span>
          </Link>

          <span className="adm-restricted-pill">
            <Lock size={12} />
            <span>Admin Access</span>
          </span>
        </div>

        <div className="adm-hero-copy">
          <h2 className="adm-hero-heading">
            Manage HireHaat with <span>Confidence</span>
          </h2>
          <p className="adm-hero-desc">
            Review provider verification documents, govern marketplace accounts, and maintain
            platform trust from one centralized console.
          </p>
        </div>

        <div className="adm-illustration-card" aria-hidden="true">
          <div className="adm-ill-header">
            <span className="adm-ill-shield">
              <ShieldCheck size={24} />
            </span>
            <span className="adm-ill-status">
              <CheckCircle2 size={13} />
              <span>Role-Enforced Access</span>
            </span>
          </div>

          <div className="adm-ill-grid">
            <div className="adm-ill-tile">
              <FileCheck2 size={17} className="adm-ill-tile-icon" />
              <strong>Verifications</strong>
              <span>Approve or reject partner KYC</span>
            </div>
            <div className="adm-ill-tile">
              <Users size={17} className="adm-ill-tile-icon" />
              <strong>User Governance</strong>
              <span>Manage customer &amp; pro status</span>
            </div>
            <div className="adm-ill-tile">
              <Lock size={17} className="adm-ill-tile-icon" />
              <strong>Audit Security</strong>
              <span>JWT + HTTP-only refresh</span>
            </div>
          </div>
        </div>

        <ul className="adm-security-list">
          <li>
            <CheckCircle2 size={16} color="#FACC15" />
            <span>Strictly restricted to authorized administrator accounts</span>
          </li>
          <li>
            <ShieldCheck size={16} color="#FACC15" />
            <span>Customer and provider accounts are blocked from this portal</span>
          </li>
        </ul>
      </aside>

      {/* Right Clean White Login Form */}
      <main className="adm-form-panel">
        <div className="adm-topbar">
          <Link to="/" className="auth-back-home">
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <Link to="/" className="adm-mobile-logo" aria-label="HireHaat Home">
            <span className="adm-logo-hire dark">Hire</span>
            <span className="adm-logo-haat">Haat</span>
          </Link>
        </div>

        <div className="adm-form-card">
          <span className="adm-form-kicker">
            <ShieldCheck size={12} />
            <span>Administrator Sign In</span>
          </span>
          <h1 className="adm-form-title">Admin Portal</h1>
          <p className="adm-form-subtitle">Sign in to manage your marketplace.</p>

          {sessionNotice && !submitError && (
            <div className="auth-banner auth-banner-warn" role="status">
              <AlertCircle size={18} />
              <span>{sessionNotice}</span>
            </div>
          )}

          {submitError && (
            <div className="auth-banner auth-banner-error" role="alert">
              <AlertCircle size={18} />
              <span>{submitError}</span>
            </div>
          )}

          <form className="adm-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field-group">
              <label htmlFor="admin-login-email" className="auth-label">
                Email Address
              </label>
              <div className="auth-input-shell">
                <Mail size={17} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="admin-login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="admin@hirehaat.com"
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
              id="admin-login-password"
              name="password"
              label="Password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: "" }));
                }
              }}
              placeholder="Enter admin password"
              autoComplete="current-password"
              error={fieldErrors.password}
              disabled={isSubmitting}
            />

            <button type="submit" className="adm-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="auth-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="adm-footer-note">
          HireHaat Admin Portal • Protected by server-side role verification.
        </p>
      </main>
    </div>
  );
}
