import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import serviceConsultationHero from "../../assets/service-consultation-hero.jpg";
import "./AuthLayout.css";

const DEFAULT_HIGHLIGHTS = [
  "Verified professionals & transparent pricing",
  "Secure session with HTTP-only refresh protection",
];

export default function AuthLayout({
  title,
  subtitle,
  visualTag = "TRUSTED HOME SERVICES",
  visualHeading = "Skilled professionals at your doorstep.",
  visualDescription = "Book verified technicians, deep cleaners, and personal tutors with upfront pricing.",
  visualImage = serviceConsultationHero,
  secondaryVisualImage = null,
  visualHighlights = DEFAULT_HIGHLIGHTS,
  reverseSplit = false,
  children,
}) {
  return (
    <div className={`auth-split-page ${reverseSplit ? "is-reversed" : ""}`}>
      {/* Visual Showcase Panel (Desktop) */}
      <aside className="auth-visual-panel" aria-hidden="true">
        {secondaryVisualImage ? (
          <div className="auth-visual-dual">
            <div
              className="auth-visual-bg auth-visual-bg-half"
              style={{ backgroundImage: `url(${visualImage})` }}
            />
            <div
              className="auth-visual-bg auth-visual-bg-half"
              style={{ backgroundImage: `url(${secondaryVisualImage})` }}
            />
          </div>
        ) : (
          <div
            className="auth-visual-bg"
            style={{ backgroundImage: `url(${visualImage})` }}
          />
        )}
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
              {visualHighlights.map((text, index) => {
                const Icon = index === 0 ? CheckCircle2 : ShieldCheck;
                return (
                  <li key={text}>
                    <Icon size={16} className="auth-hl-icon" />
                    <span>{text}</span>
                  </li>
                );
              })}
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
