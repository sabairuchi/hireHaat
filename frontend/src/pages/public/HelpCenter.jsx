import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  LifeBuoy,
  Lock,
  Search,
  ShieldCheck,
  Star,
  User,
  X,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import {
  HELP_CATEGORIES,
  HELP_FAQS,
  HELP_SUGGESTIONS,
  SUPPORT_AUDIENCE_CARDS,
} from "../../data/helpCenterData";
import "./HelpCenter.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

const CATEGORY_ICONS = {
  user: User,
  search: Search,
  calendar: Calendar,
  creditCard: CreditCard,
  shield: ShieldCheck,
  fileText: FileText,
  star: Star,
  lock: Lock,
};

export default function HelpCenter() {
  const navigate = useNavigate();
  const [navSearchQuery, setNavSearchQuery] = useState("");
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

  const [helpQuery, setHelpQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [openFaqId, setOpenFaqId] = useState(HELP_FAQS[0].id);

  const filteredFaqs = useMemo(() => {
    const q = helpQuery.trim().toLowerCase();
    return HELP_FAQS.filter((faq) => {
      const matchesCat =
        activeCategory === "all" || faq.categoryId === activeCategory;
      const matchesQuery =
        !q ||
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [helpQuery, activeCategory]);

  const scrollToFaqs = () => {
    document
      .getElementById("help-popular-questions")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectCategory = (categoryId) => {
    setActiveCategory((prev) => (prev === categoryId ? "all" : categoryId));
    scrollToFaqs();
  };

  const handlePickSuggestion = (term) => {
    setActiveCategory("all");
    setHelpQuery(term);
    scrollToFaqs();
  };

  const handleClearSearch = () => {
    setHelpQuery("");
    setActiveCategory("all");
  };

  return (
    <div className="hc-page">
      <Navbar
        searchQuery={navSearchQuery}
        setSearchQuery={setNavSearchQuery}
        selectedLocality={selectedLocality}
        setSelectedLocality={setSelectedLocality}
        localities={LOCALITIES}
        onLoginClick={() => navigate("/login")}
        onBecomeProClick={() => navigate("/provider/register")}
      />

      <main>
        {/* 1. Hero Section */}
        <section className="hc-hero" aria-label="Help and Support Hero">
          <div className="hc-hero-glow" aria-hidden="true" />
          <div className="hc-hero-inner">
            <span className="hc-hero-badge">
              <LifeBuoy size={12} />
              <span>Help &amp; Support Center</span>
            </span>

            <h1 className="hc-hero-title">How can we help you?</h1>
            <p className="hc-hero-sub">
              Find answers, explore helpful guides and get the support you need
              with HireHaat.
            </p>

            <div className="hc-search-shell">
              <Search size={18} color="#71717a" aria-hidden="true" />
              <input
                type="text"
                className="hc-search-input"
                placeholder="Search help articles &amp; questions (e.g. Booking, Refund, Login)..."
                value={helpQuery}
                onChange={(e) => setHelpQuery(e.target.value)}
                aria-label="Search help articles and questions"
              />
              {helpQuery && (
                <button
                  type="button"
                  className="hc-search-clear"
                  onClick={() => setHelpQuery("")}
                  aria-label="Clear help search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="hc-suggestions" aria-label="Suggested help topics">
              <span style={{ fontSize: 12, color: "#a1a1aa" }}>Popular:</span>
              {HELP_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="hc-suggestion-chip"
                  onClick={() => handlePickSuggestion(term)}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Choose Your Support */}
        <section className="hc-section hc-section-warm" aria-label="Choose Your Support">
          <div className="hc-wrap">
            <div className="hc-section-head">
              <span className="hc-section-kicker">Choose Your Support</span>
              <h2 className="hc-section-title">Tailored Help for Every Role</h2>
            </div>

            <div className="hc-audience-grid">
              {SUPPORT_AUDIENCE_CARDS.map((card) => (
                <article key={card.id} className="hc-audience-card">
                  <div>
                    <span className="hc-section-kicker">{card.badge}</span>
                    <h3 style={{ margin: "4px 0 8px", fontSize: 20, fontWeight: 800 }}>
                      {card.title}
                    </h3>
                    <p style={{ margin: "0 0 14px", fontSize: 14, color: "#52525b", lineHeight: 1.55 }}>
                      {card.description}
                    </p>
                    <ul className="hc-audience-list">
                      {card.topics.map((topic) => (
                        <li key={topic}>{topic}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <button
                      type="button"
                      className="hc-btn-yellow"
                      onClick={() => handleSelectCategory(card.targetCategory)}
                    >
                      <span>Explore {card.title}</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Help Categories */}
        <section className="hc-section" aria-label="Help Categories">
          <div className="hc-wrap">
            <div className="hc-section-head">
              <span className="hc-section-kicker">Browse Topics</span>
              <h2 className="hc-section-title">Help Categories</h2>
            </div>

            <div className="hc-categories-grid">
              {HELP_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.iconName] || LifeBuoy;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`hc-cat-card ${isActive ? "active" : ""}`}
                    onClick={() => handleSelectCategory(cat.id)}
                  >
                    <span className="hc-cat-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <h3>{cat.title}</h3>
                    <p>{cat.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Popular Questions */}
        <section
          id="help-popular-questions"
          className="hc-section hc-section-warm"
          aria-label="Popular Questions"
        >
          <div className="hc-wrap">
            <div className="hc-section-head">
              <span className="hc-section-kicker">FAQ</span>
              <h2 className="hc-section-title">Popular Questions</h2>
              {(activeCategory !== "all" || helpQuery.trim()) && (
                <div style={{ marginTop: 12, display: "flex", justifyContent: "center", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{ fontSize: 13, color: "#52525b" }}>
                    Showing {filteredFaqs.length} matching question
                    {filteredFaqs.length === 1 ? "" : "s"}
                  </span>
                  <button
                    type="button"
                    className="hc-faq-link"
                    style={{ cursor: "pointer" }}
                    onClick={handleClearSearch}
                  >
                    <X size={13} />
                    <span>Clear Filters</span>
                  </button>
                </div>
              )}
            </div>

            {filteredFaqs.length === 0 ? (
              <div
                style={{
                  maxWidth: 540,
                  margin: "0 auto",
                  textAlign: "center",
                  padding: "32px 24px",
                  background: "#ffffff",
                  borderRadius: 16,
                  border: "1px solid #e4e4e7",
                }}
              >
                <p style={{ margin: "0 0 14px", fontSize: 15, color: "#3f3f46" }}>
                  No help articles matched &ldquo;{helpQuery}&rdquo;. Try another
                  keyword or browse all categories.
                </p>
                <button
                  type="button"
                  className="hc-btn-yellow"
                  onClick={handleClearSearch}
                >
                  Clear Search &amp; Filters
                </button>
              </div>
            ) : (
              <div className="hc-faq-list">
                {filteredFaqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <article
                      key={faq.id}
                      className={`hc-faq-item ${isOpen ? "open" : ""}`}
                    >
                      <button
                        type="button"
                        className="hc-faq-trigger"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenFaqId((prev) => (prev === faq.id ? "" : faq.id))
                        }
                      >
                        <span>{faq.question}</span>
                        {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>

                      {isOpen && (
                        <div className="hc-faq-body">
                          <p style={{ margin: 0 }}>{faq.answer}</p>
                          {Array.isArray(faq.links) && faq.links.length > 0 && (
                            <div className="hc-faq-links">
                              {faq.links.map((lnk) => (
                                <Link key={lnk.to + lnk.label} to={lnk.to} className="hc-faq-link">
                                  <span>{lnk.label}</span>
                                  <ArrowRight size={13} />
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 5. Still Need a Hand CTA */}
        <section className="hc-cta-section" aria-label="Contact Support">
          <div className="hc-cta-inner">
            <h2>Still need a hand?</h2>
            <p>
              Our support team is here to help you find the right direction.
              Submit an enquiry directly through our Contact Us form.
            </p>
            <Link to="/contact" className="hc-btn-yellow">
              <span>Go to Contact Us</span>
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
