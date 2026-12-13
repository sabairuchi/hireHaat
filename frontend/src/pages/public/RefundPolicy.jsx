import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Headphones,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import {
  REFUND_FAQS,
  REFUND_LAST_UPDATED,
  REFUND_PROCESS_STEPS,
  REFUND_SECTIONS,
  ROLE_POLICY_CARDS,
} from "../../data/refundPolicyData";
import "./PrivacyPolicy.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

const STEP_ICONS = {
  cancel: XCircle,
  reschedule: CalendarClock,
  payment: CreditCard,
  support: Headphones,
};

export default function RefundPolicy() {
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

  const [activeSectionId, setActiveSectionId] = useState(REFUND_SECTIONS[0].id);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState(REFUND_FAQS[0].id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const elements = REFUND_SECTIONS.map((s) =>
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
        {/* 1. Hero Section */}
        <section className="pp-hero" aria-label="Refund and Cancellation Policy Hero">
          <div className="pp-hero-orb" aria-hidden="true" />

          <div className="pp-hero-inner">
            <span className="pp-hero-badge">
              <RotateCcw size={12} />
              <span>Cancellations &amp; Refunds</span>
            </span>

            <h1 className="pp-hero-title">Refund &amp; Cancellation Policy</h1>
            <p className="pp-hero-sub">
              Understand how cancellations, rescheduling and refunds work when
              booking services through HireHaat.
            </p>

            <div className="pp-updated-pill">
              <Calendar size={14} />
              <span>Last Updated: {REFUND_LAST_UPDATED}</span>
            </div>
          </div>
        </section>

        {/* 2. Cancellation & Refund Process Visual */}
        <section className="pp-highlights" aria-label="Cancellation and Refund Process">
          <div
            className="pp-highlights-grid"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}
          >
            {REFUND_PROCESS_STEPS.map((item) => {
              const Icon = STEP_ICONS[item.iconName] || ShieldCheck;
              return (
                <article key={item.id} className="pp-highlight-card">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 10,
                    }}
                  >
                    <span className="pp-highlight-icon" aria-hidden="true" style={{ marginBottom: 0 }}>
                      <Icon size={20} />
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "#854d0e",
                        background: "#fef9c3",
                        border: "1px solid #fde047",
                        padding: "3px 9px",
                        borderRadius: 999,
                      }}
                    >
                      Step {item.step}
                    </span>
                  </div>
                  <h2>{item.title}</h2>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>

          {/* Separate Customer & Provider Policy Cards */}
          <div
            className="pp-wrap"
            style={{
              marginTop: 24,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 18,
            }}
          >
            {ROLE_POLICY_CARDS.map((card) => (
              <article
                key={card.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e4e4e7",
                  borderRadius: 16,
                  padding: "22px 24px",
                  boxShadow: "0 4px 16px rgba(17, 17, 17, 0.03)",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "#fef08a",
                    color: "#854d0e",
                    marginBottom: 10,
                  }}
                >
                  {card.badge}
                </span>
                <h2 style={{ margin: "0 0 10px", fontSize: 18, fontWeight: 800, color: "#111111" }}>
                  {card.title}
                </h2>
                <ul style={{ margin: 0, paddingLeft: 18, color: "#3f3f46", fontSize: 14, lineHeight: 1.65 }}>
                  {card.points.map((pt, idx) => (
                    <li key={idx} style={{ marginBottom: 6 }}>
                      {pt}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* 3. Policy Content + Sticky / Collapsible TOC */}
        <section className="pp-doc-section" aria-label="Refund and Cancellation Document">
          <div className="pp-doc-layout">
            {/* Desktop Sticky TOC */}
            <aside className="pp-toc-sidebar" aria-label="Table of Contents">
              <h2 className="pp-toc-title">On This Page</h2>
              <ul className="pp-toc-list">
                {REFUND_SECTIONS.map((section) => (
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
                      {REFUND_SECTIONS.map((section) => (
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
                {REFUND_SECTIONS.map((section) => (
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

                    {section.notice && (
                      <div className="pp-review-box" role="note">
                        {section.notice}
                      </div>
                    )}
                  </section>
                ))}

                {/* Expandable FAQ Section */}
                <section
                  className="pp-section-block"
                  aria-label="Frequently Asked Questions"
                  style={{ marginTop: 12 }}
                >
                  <div className="pp-section-head">
                    <span className="pp-section-num">FAQ</span>
                    <h2 className="pp-section-heading">
                      Common Cancellation &amp; Refund Questions
                    </h2>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {REFUND_FAQS.map((faq) => {
                      const isOpen = openFaqId === faq.id;
                      return (
                        <div
                          key={faq.id}
                          style={{
                            border: "1px solid #e4e4e7",
                            borderRadius: 12,
                            background: isOpen ? "#fefce8" : "#ffffff",
                            overflow: "hidden",
                          }}
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() =>
                              setOpenFaqId((prev) => (prev === faq.id ? "" : faq.id))
                            }
                            style={{
                              width: "100%",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 12,
                              padding: "14px 16px",
                              background: "transparent",
                              border: "none",
                              textAlign: "left",
                              fontWeight: 700,
                              fontSize: 14.5,
                              color: "#111111",
                              cursor: "pointer",
                            }}
                          >
                            <span>{faq.question}</span>
                            {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                          </button>
                          {isOpen && (
                            <div
                              style={{
                                padding: "0 16px 14px",
                                fontSize: 14,
                                lineHeight: 1.6,
                                color: "#3f3f46",
                              }}
                            >
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </article>
            </div>
          </div>
        </section>

        {/* 4. Final Contact & Related Policies Section */}
        <section className="pp-cta-section" aria-label="Refund Support">
          <div className="pp-cta-inner">
            <h2>Need Help With a Cancellation or Refund?</h2>
            <p>
              Reach out to our support team for assistance, or review our related
              legal policies.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/contact" className="pp-cta-btn">
                <span>Contact HireHaat</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/terms-and-conditions"
                className="pp-cta-btn"
                style={{ background: "#ffffff", color: "#111111", border: "1px solid #d4d4d8" }}
              >
                <span>Terms &amp; Conditions</span>
              </Link>
              <Link
                to="/privacy-policy"
                className="pp-cta-btn"
                style={{ background: "#ffffff", color: "#111111", border: "1px solid #d4d4d8" }}
              >
                <span>Privacy Policy</span>
              </Link>
            </div>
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
