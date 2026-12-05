import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import serviceConsultationHero from "../../assets/service-consultation-hero.jpg";
import "./AuthLayout.css";

export default function AuthLayout({
  title,
  subtitle,
  visualTag = "TRUSTED HOME SERVICES",
  visualHeading = "Skilled professionals at your doorstep.",
  visualDescription = "Book verified technicians, deep cleaners, and personal tutors with upfront pricing.",
  children,
}) {
  return (
    <div className="auth-split-page">
      {/* Left Visual Showcase Panel (Desktop) */}
      <aside className="auth-visual-panel" aria-hidden="true">
        <div
          className="auth-visual-bg"
          style={{ backgroundImage: `url(${serviceConsultationHero})` }}
        />
        <div className="auth-visual-overlay" />

        <div className="auth-visual-inner">
          <Link to="/" className="auth-brand-link" tabIndex={-1}>
            <span className="auth-brand-hire">Hire</span>
            <span className="auth-brand-haat">Haat</span>
          </Link>

          <div className="auth-visual-copy">
            <span className="auth-visual-tag">{visualTag}</span>
            <h2 className="auth-visual-heading">{visualHeading}</h2>
            <p className="auth-visual-desc">{visualDescription}</p>

            <ul className="auth-visual-highlights">
              <li>
                <CheckCircle2 size={16} className="auth-hl-icon" />
                <span>Verified professionals &amp; transparent pricing</span>
              </li>
              <li>
                <ShieldCheck size={16} className="auth-hl-icon" />
                <span>Secure session with HTTP-only refresh protection</span>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="auth-form-panel">
        <div className="auth-form-topbar">
          <Link to="/" className="auth-back-home">
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <Link to="/" className="auth-mobile-brand" aria-label="HireHaat Home">
            <span className="auth-brand-hire dark">Hire</span>
            <span className="auth-brand-haat">Haat</span>
          </Link>
        </div>

        <div className="auth-form-container">
          <header className="auth-form-header">
            <h1 className="auth-form-title">{title}</h1>
            <p className="auth-form-subtitle">{subtitle}</p>
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
