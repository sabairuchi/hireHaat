import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Globe, X } from "lucide-react";
import "./Footer.css";

function getConfiguredSocialLinks() {
  const candidates = [
    {
      id: "instagram",
      label: "Instagram",
      href: import.meta.env.VITE_SOCIAL_INSTAGRAM_URL,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      href: import.meta.env.VITE_SOCIAL_LINKEDIN_URL,
    },
    {
      id: "twitter",
      label: "X (Twitter)",
      href: import.meta.env.VITE_SOCIAL_TWITTER_URL,
    },
    {
      id: "facebook",
      label: "Facebook",
      href: import.meta.env.VITE_SOCIAL_FACEBOOK_URL,
    },
  ];

  return candidates.filter(
    (item) => typeof item.href === "string" && item.href.trim().length > 0
  );
}

export default function Footer({
  socialLinks = getConfiguredSocialLinks(),
  onNavigateSection = () => {},
  onOpenCustomerPortal = () => {},
  onOpenProviderPortal = () => {},
}) {
  const [openGroup, setOpenGroup] = useState("explore");
  const [infoModal, setInfoModal] = useState(null);

  const toggleGroup = (groupId) => {
    setOpenGroup((prev) => (prev === groupId ? null : groupId));
  };

  const scrollToSection = (sectionId, categoryName) => {
    onNavigateSection(categoryName);
    if (sectionId === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <footer className="hirehaat-footer" id="footer" aria-label="HireHaat Footer">
      <div className="ft-container">
        <div className="ft-grid">
          {/* Column 1 — Brand */}
          <div className="ft-brand-col">
            <a
              href="#top"
              className="ft-logo"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("top");
              }}
              aria-label="HireHaat Home"
            >
              <span className="ft-logo-hire">Hire</span>
              <span className="ft-logo-haat">Haat</span>
            </a>

            <p className="ft-brand-desc">
              Your trusted platform for everyday services.
            </p>

            {/* Render social links only when configured */}
            {socialLinks.length > 0 && (
              <div className="ft-social-row" aria-label="Social Media">
                {socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ft-social-link"
                    aria-label={social.label}
                    title={social.label}
                  >
                    <Globe size={16} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Column 2 — Explore */}
          <div
            className={`ft-link-group ${
              openGroup === "explore" ? "is-open" : ""
            }`}
          >
            <button
              type="button"
              className="ft-group-trigger"
              onClick={() => toggleGroup("explore")}
              aria-expanded={openGroup === "explore"}
            >
              <span className="ft-group-title">Explore</span>
              <ChevronDown size={16} className="ft-group-chevron" />
            </button>
            <ul className="ft-link-list">
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() => scrollToSection("top")}
                >
                  Home
                </button>
              </li>
              <li>
                <Link
                  to="/services"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  All Services
                </Link>
              </li>
              <li>
                <Link
                  to="/services/beauty-wellness"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Beauty &amp; Wellness
                </Link>
              </li>
              <li>
                <Link
                  to="/services/repairing-maintenance"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Repairing &amp; Maintenance
                </Link>
              </li>
              <li>
                <Link
                  to="/services/home-cleaning"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Home Cleaning
                </Link>
              </li>
              <li>
                <Link
                  to="/services/education"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Education
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 — For Customers */}
          <div
            className={`ft-link-group ${
              openGroup === "customers" ? "is-open" : ""
            }`}
          >
            <button
              type="button"
              className="ft-group-trigger"
              onClick={() => toggleGroup("customers")}
              aria-expanded={openGroup === "customers"}
            >
              <span className="ft-group-title">For Customers</span>
              <ChevronDown size={16} className="ft-group-chevron" />
            </button>
            <ul className="ft-link-list">
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={onOpenCustomerPortal}
                >
                  My Bookings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={onOpenCustomerPortal}
                >
                  My Profile
                </button>
              </li>
              <li>
                <Link
                  to="/help"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Help &amp; Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4 — For Partners */}
          <div
            className={`ft-link-group ${
              openGroup === "partners" ? "is-open" : ""
            }`}
          >
            <button
              type="button"
              className="ft-group-trigger"
              onClick={() => toggleGroup("partners")}
              aria-expanded={openGroup === "partners"}
            >
              <span className="ft-group-title">For Partners</span>
              <ChevronDown size={16} className="ft-group-chevron" />
            </button>
            <ul className="ft-link-list">
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() => scrollToSection("become-a-partner")}
                >
                  Become a Partner
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={onOpenProviderPortal}
                >
                  Partner Login
                </button>
              </li>
            </ul>
          </div>

          {/* Column 5 — Company & Legal */}
          <div
            className={`ft-link-group ${
              openGroup === "company" ? "is-open" : ""
            }`}
          >
            <button
              type="button"
              className="ft-group-trigger"
              onClick={() => toggleGroup("company")}
              aria-expanded={openGroup === "company"}
            >
              <span className="ft-group-title">Company &amp; Legal</span>
              <ChevronDown size={16} className="ft-group-chevron" />
            </button>
            <ul className="ft-link-list">
              <li>
                <Link
                  to="/about"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy-policy"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-and-conditions"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  to="/refund-policy"
                  className="ft-link-btn"
                  style={{ textDecoration: "none", display: "inline-block" }}
                >
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Divider & Copyright Bar */}
        <div className="ft-bottom-bar">
          <p className="ft-copyright">
            Copyright © 2026 HireHaat. All Rights Reserved.
          </p>

          <div className="ft-bottom-legal">
            <Link
              to="/privacy-policy"
              className="ft-legal-link"
              style={{ textDecoration: "none" }}
            >
              Privacy Policy
            </Link>
            <span className="ft-legal-sep" aria-hidden="true">
              •
            </span>
            <Link
              to="/terms-and-conditions"
              className="ft-legal-link"
              style={{ textDecoration: "none" }}
            >
              Terms &amp; Conditions
            </Link>
            <span className="ft-legal-sep" aria-hidden="true">
              •
            </span>
            <Link
              to="/refund-policy"
              className="ft-legal-link"
              style={{ textDecoration: "none" }}
            >
              Refund Policy
            </Link>
          </div>
        </div>
      </div>

      {/* Lightweight Info Modal for Pending Legal/Support Pages */}
      {infoModal && (
        <div
          className="ft-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={infoModal.title}
          onClick={() => setInfoModal(null)}
        >
          <div className="ft-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="ft-modal-header">
              <h3>{infoModal.title}</h3>
              <button
                type="button"
                className="ft-modal-close"
                onClick={() => setInfoModal(null)}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>
            <p className="ft-modal-text">{infoModal.summary}</p>
            <button
              type="button"
              className="ft-modal-ok"
              onClick={() => setInfoModal(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  );
}
