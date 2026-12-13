import { Link } from "react-router-dom";
import { ArrowLeft, Briefcase, ShieldCheck, TrendingUp, Users } from "lucide-react";
import partnerMalePro from "../../assets/partner-male-pro.jpg";
import partnerFemalePro from "../../assets/partner-female-pro.jpg";
import discoverHomeCleaning from "../../assets/discover-home-cleaning.jpg";
import "./ProviderAuth.css";

const PARTNER_BENEFITS = [
  { icon: Users, label: "Get More Customers" },
  { icon: TrendingUp, label: "Grow Your Business" },
  { icon: Briefcase, label: "Manage Your Services" },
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
            Your Skills Deserve <span>More Opportunities.</span>
          </h2>
          <p className="pa-showcase-desc">
            Join HireHaat, connect with customers and build a successful service business.
          </p>
        </div>

        <div className="pa-photo-stage">
          <div className="pa-photo-main">
            <img
              src={partnerMalePro}
              alt="Indian male service technician wearing yellow HireHaat uniform"
            />
            <div className="pa-photo-caption">
              <strong>Verified Technicians</strong>
              <span>HireHaat Pro</span>
            </div>
          </div>

          <div className="pa-photo-stack">
            <div className="pa-photo-sub">
              <img
                src={partnerFemalePro}
                alt="Indian female beauty and wellness service professional in black uniform"
              />
              <span className="pa-photo-sub-tag">Beauty &amp; Wellness</span>
            </div>

            <div className="pa-photo-sub">
              <img
                src={discoverHomeCleaning}
                alt="Indian home cleaning service professional"
              />
              <span className="pa-photo-sub-tag">Home Services</span>
            </div>
          </div>
        </div>

        <div className="pa-benefits">
          {PARTNER_BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="pa-benefit-item">
                <span className="pa-benefit-icon">
                  <Icon size={15} />
                </span>
                <span>{item.label}</span>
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
