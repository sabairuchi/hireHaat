import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import {
  PRIVACY_HIGHLIGHTS,
  PRIVACY_LAST_UPDATED,
  PRIVACY_SECTIONS,
} from "../../data/privacyPolicyData";
import "./PrivacyPolicy.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

const HIGHLIGHT_ICONS = {
  file: FileText,
  sliders: SlidersHorizontal,
  shield: ShieldCheck,
};

export default function PrivacyPolicy() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocality, setSelectedLocality] = useState(() => {
    try {
      return (
        window.localStorage.getItem("hirehaat_confirmed_location") ||
        "Najafgarh, New Delhi"
      );
    } catch {
      return "Najafgarh, New Delhi";
    }
  });

  const [activeSectionId, setActiveSectionId] = useState(
    PRIVACY_SECTIONS[0].id
  );
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  // Track active section while scrolling
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const elements = PRIVACY_SECTIONS.map((s) =>
      document.getElementById(s.id)
    ).filter(Boolean);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries.find((entry) => entry.isIntersecting);
        if (visibleEntry?.target?.id) {
          setActiveSectionId(visibleEntry.target.id);
        }
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = useCallback((sectionId) => {
    setActiveSectionId(sectionId);
    setMobileTocOpen(false);
    document
      .getElementById(sectionId)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <div className="pp-page">
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedLocality={selectedLocality}
        setSelectedLocality={setSelectedLocality}
        localities={LOCALITIES}
        onLoginClick={() => navigate("/login")}
        onBecomeProClick={() => navigate("/provider/register")}
      />

      <main>
        {/* 1. Privacy Hero Section */}
        <section className="pp-hero" aria-label="Privacy Policy Hero">
          <div className="pp-hero-orb" aria-hidden="true" />

          <div className="pp-hero-inner">
            <span className="pp-hero-badge">
              <Lock size={12} />
              <span>Privacy &amp; Security</span>
            </span>

            <h1 className="pp-hero-title">Your Privacy. Our Responsibility.</h1>
            <p className="pp-hero-sub">
              Your trust matters to us. Learn how HireHaat handles your information and
              respects your privacy.
            </p>

            <div className="pp-updated-pill">
              <Calendar size={14} />
              <span>Last Updated: {PRIVACY_LAST_UPDATED}</span>
            </div>
          </div>
        </section>

        {/* 2. Privacy Highlights */}
        <section className="pp-highlights" aria-label="Privacy Highlights">
          <div className="pp-highlights-grid">
            {PRIVACY_HIGHLIGHTS.map((item) => {
              const Icon = HIGHLIGHT_ICONS[item.iconName] || ShieldCheck;
              return (
                <article key={item.id} className="pp-highlight-card">
                  <span className="pp-highlight-icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <h2>{item.title}</h2>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3. Policy Content + Sticky / Collapsible TOC */}
        <section className="pp-doc-section" aria-label="Privacy Policy Document">
          <div className="pp-doc-layout">
            {/* Desktop Sticky TOC */}
            <aside className="pp-toc-sidebar" aria-label="Table of Contents">
              <h2 className="pp-toc-title">On This Page</h2>
              <ul className="pp-toc-list">
                {PRIVACY_SECTIONS.map((section) => (
                  <li key={section.id}>
                    <button
                      type="button"
                      className={`pp-toc-btn ${
                        activeSectionId === section.id ? "active" : ""
                      }`}
                      onClick={() => scrollToSection(section.id)}
                    >
                      <span className="pp-toc-num">{section.number}</span>
                      <span>{section.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            {/* Right Document Column */}
            <div>
              {/* Mobile Collapsible TOC */}
              <div className="pp-mobile-toc">
                <button
                  type="button"
                  className="pp-mobile-toc-trigger"
                  aria-expanded={mobileTocOpen}
                  onClick={() => setMobileTocOpen((prev) => !prev)}
                >
                  <span>On This Page</span>
                  {mobileTocOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                {mobileTocOpen && (
                  <div className="pp-mobile-toc-panel">
                    <ul className="pp-toc-list">
                      {PRIVACY_SECTIONS.map((section) => (
                        <li key={section.id}>
                          <button
                            type="button"
                            className={`pp-toc-btn ${
                              activeSectionId === section.id ? "active" : ""
                            }`}
                            onClick={() => scrollToSection(section.id)}
                          >
                            <span className="pp-toc-num">{section.number}</span>
                            <span>{section.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <article className="pp-article-col">
                {PRIVACY_SECTIONS.map((section) => (
                  <section
                    key={section.id}
                    id={section.id}
                    className="pp-section-block"
                    aria-labelledby={`heading-${section.id}`}
                  >
                    <div className="pp-section-head">
                      <span className="pp-section-num">{section.number}</span>
                      <h2
                        id={`heading-${section.id}`}
                        className="pp-section-heading"
                      >
                        {section.title}
                      </h2>
                    </div>

                    {section.paragraphs.map((text, idx) => (
                      <p key={idx} className="pp-paragraph">
                        {text}
                      </p>
                    ))}

                    {section.ownerReviewNote && (
                      <div className="pp-review-box" role="note">
                        {section.ownerReviewNote}
                      </div>
                    )}
                  </section>
                ))}
              </article>
            </div>
          </div>
        </section>

        {/* 4. Final Privacy Contact Section */}
        <section className="pp-cta-section" aria-label="Privacy Questions">
          <div className="pp-cta-inner">
            <h2>Questions About Your Privacy?</h2>
            <p>
              We&apos;re here to help. Reach out to the HireHaat team if you have
              questions about your personal information or this policy.
            </p>
            <Link to="/contact" className="pp-cta-btn">
              <span>Contact HireHaat</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <Footer
        onNavigateSection={() => navigate("/")}
        onOpenCustomerPortal={() => navigate("/login")}
        onOpenProviderPortal={() => navigate("/provider/login")}
      />
    </div>
  );
}
