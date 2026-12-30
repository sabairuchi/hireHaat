import { Link } from "react-router-dom";
import { ArrowLeft, Briefcase, ShieldCheck, TrendingUp, Users } from "lucide-react";
import partnerMalePro from "../../assets/partner-male-pro.jpg";
import partnerFemalePro from "../../assets/partner-female-pro.jpg";
import discoverHomeCleaning from "../../assets/discover-home-cleaning.jpg";
import "./ProviderAuth.css";

const PARTNER_BENEFITS = [
  { icon: Users, label: "Reach More Customers", detail: "Direct local requests" },
  { icon: TrendingUp, label: "Grow Your Business", detail: "Flexible scheduling" },
  { icon: Briefcase, label: "Build Verified Trust", detail: "KYC-backed profile" },
];

export default function ProviderAuthLayout({ kicker, title, subtitle, children }) {
  return (
    <div className="pa-page">
      {/* LEFT PANEL — BRAND SHOWCASE */}
      <aside className="pa-showcase" aria-label="HireHaat Partner Benefits">
        <div className="pa-showcase-top">
          <Link to="/" className="pa-logo" aria-label="HireHaat Home">
            <span className="pa-logo-hire">Hire</span>
            <span className="pa-logo-haat">Haat</span>
          </Link>

          <span className="pa-partner-badge">
            <ShieldCheck size={13} />
            <span>Partner Portal</span>
          </span>
        </div>

        <div className="pa-showcase-copy">
          <h2 className="pa-showcase-heading">
            Your Skills Deserve <span className="pa-accent-underline">More Opportunities.</span>
          </h2>
          <p className="pa-showcase-desc">
            Join HireHaat as a verified partner, connect with customers in your area, and manage bookings from one workspace.
          </p>
        </div>

        <div className="pa-photo-stage">
          <div className="pa-photo-main">
            <img
              src={partnerMalePro}
              alt="Indian male service technician wearing yellow HireHaat uniform"
            />
            <div className="pa-photo-scrim" aria-hidden="true" />
            <div className="pa-photo-caption">
              <div>
                <strong>Verified Technicians</strong>
                <span className="pa-photo-caption-sub">Repairs &amp; Maintenance</span>
              </div>
              <span className="pa-photo-caption-pill">HireHaat Pro</span>
            </div>
          </div>

          <div className="pa-photo-stack">
            <div className="pa-photo-sub">
              <img
                src={partnerFemalePro}
                alt="Indian female beauty and wellness service professional in black uniform"
              />
              <div className="pa-photo-scrim" aria-hidden="true" />
              <span className="pa-photo-sub-tag">Beauty &amp; Wellness</span>
            </div>

            <div className="pa-photo-sub">
              <img
                src={discoverHomeCleaning}
                alt="Indian home cleaning service professional"
              />
              <div className="pa-photo-scrim" aria-hidden="true" />
              <span className="pa-photo-sub-tag">Home Services</span>
            </div>
          </div>
        </div>

        <div className="pa-benefits">
          {PARTNER_BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="pa-benefit-item">
                <span className="pa-benefit-icon" aria-hidden="true">
                  <Icon size={15} />
                </span>
                <div className="pa-benefit-copy">
                  <span className="pa-benefit-label">{item.label}</span>
                  <span className="pa-benefit-detail">{item.detail}</span>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* RIGHT PANEL — AUTHENTICATION FORM */}
      <main className="pa-form-side">
        <div className="pa-topbar">
          <Link to="/" className="auth-back-home">
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <Link to="/" className="pa-mobile-logo" aria-label="HireHaat Home">
            <span className="pa-logo-hire dark">Hire</span>
            <span className="pa-logo-haat">Haat</span>
          </Link>
        </div>

        <div className="pa-form-card">
          <header className="pa-form-header">
            {kicker && <span className="pa-form-kicker">{kicker}</span>}
            <h1 className="pa-form-title">{title}</h1>
            <p className="pa-form-subtitle">{subtitle}</p>
          </header>

          {children}
        </div>

        <p className="pa-footer-note">
          Protected by HireHaat JWT &amp; HTTP-only session security.
        </p>
      </main>
    </div>
  );
}
