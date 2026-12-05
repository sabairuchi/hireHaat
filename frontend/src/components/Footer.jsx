import { useState } from "react";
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

  const openInfoNotice = (title, summary) => {
    setInfoModal({ title, summary });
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
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() => scrollToSection("most-booked-services")}
                >
                  All Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    scrollToSection("discover-hirehaat", "Beauty & Wellness")
                  }
                >
                  Beauty &amp; Wellness
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    scrollToSection(
                      "home-repairs-upgrades",
                      "Repairing & Maintenance"
                    )
                  }
                >
                  Home Repairs &amp; Maintenance
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    scrollToSection("explore-services", "Home Cleaning")
                  }
                >
                  Home Cleaning
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    scrollToSection("education-services", "Education")
                  }
                >
                  Education
                </button>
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
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    openInfoNotice(
                      "Help & Support",
                      "Customer support documentation and live ticket assistance will connect here once support endpoints are configured."
                    )
                  }
                >
                  Help &amp; Support
                </button>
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
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() => scrollToSection("discover-hirehaat")}
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    openInfoNotice(
                      "Contact Us",
                      "Official HireHaat contact channels will appear here once configured."
                    )
                  }
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    openInfoNotice(
                      "Privacy Policy",
                      "HireHaat's Privacy Policy page will be linked here once published."
                    )
                  }
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    openInfoNotice(
                      "Terms & Conditions",
                      "HireHaat's Terms & Conditions page will be linked here once published."
                    )
                  }
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="ft-link-btn"
                  onClick={() =>
                    openInfoNotice(
                      "Refund Policy",
                      "HireHaat's Refund Policy page will be linked here once published."
                    )
                  }
                >
                  Refund Policy
                </button>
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
            <button
              type="button"
              className="ft-legal-link"
              onClick={() =>
                openInfoNotice(
                  "Privacy Policy",
                  "HireHaat's Privacy Policy page will be linked here once published."
                )
              }
            >
              Privacy Policy
            </button>
            <span className="ft-legal-sep" aria-hidden="true">
              •
            </span>
            <button
              type="button"
              className="ft-legal-link"
              onClick={() =>
                openInfoNotice(
                  "Terms & Conditions",
                  "HireHaat's Terms & Conditions page will be linked here once published."
                )
              }
            >
              Terms &amp; Conditions
            </button>
            <span className="ft-legal-sep" aria-hidden="true">
              •
            </span>
            <button
              type="button"
              className="ft-legal-link"
              onClick={() =>
                openInfoNotice(
                  "Refund Policy",
                  "HireHaat's Refund Policy page will be linked here once published."
                )
              }
            >
              Refund Policy
            </button>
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
