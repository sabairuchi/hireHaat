import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Navbar from "../Navbar";
import Footer from "../Footer";
import { fetchPublicCatalogue } from "../../services/catalogueService";
import {
  fetchPublicCuratedProviders,
  resolveCuratedImageUrl,
} from "../../services/curatedProviderService";
import "../../pages/public/HomeCleaning.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

const EXCLUDED_KEYWORDS = [
  "paint",
  "carpenter",
  "carpentry",
  "wall crack",
  "wall-crack",
  "putty",
  "waterproof",
  "dampness",
];

export default function CategoryLandingTemplate({
  categorySlug,
  categoryName,
  badgeText,
  heroTitle,
  heroSubtitle,
  heroImage,
  heroAlt,
  searchPlaceholder,
  catalogueTitle,
  catalogueSubtitle,
  providersTitle,
  providersSubtitle,
  whyCards = [],
  faqs = [],
  ctaTitle = "Explore More Services on HireHaat",
  ctaSubtitle = "Browse all categories or reach out to our team if you need assistance.",
}) {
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

  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");

  const [providers, setProviders] = useState([]);
  const [openFaqId, setOpenFaqId] = useState(faqs[0]?.id || "");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [categorySlug]);

  useEffect(() => {
    let active = true;
    fetchPublicCatalogue({ category: categorySlug })
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data?.services) ? data.services : [];
        const safeList = list.filter(
          (svc) =>
            !EXCLUDED_KEYWORDS.some((kw) =>
              String(svc.name || "").toLowerCase().includes(kw)
            )
        );
        setServices(safeList);
        setServicesError("");
      })
      .catch(() => {
        if (!active) return;
        setServicesError(`Unable to load ${categoryName} services right now.`);
      })
      .finally(() => {
        if (active) setLoadingServices(false);
      });

    fetchPublicCuratedProviders({ category: categoryName })
      .then((data) => {
        if (!active) return;
        setProviders(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!active) return;
        setProviders([]);
      });

    return () => {
      active = false;
    };
  }, [categorySlug, categoryName]);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (svc) =>
        svc.name.toLowerCase().includes(q) ||
        (svc.description || "").toLowerCase().includes(q)
    );
  }, [services, serviceSearch]);

  const scrollToServices = () => {
    document
      .getElementById("category-services-list")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="hcl-page">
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
        {/* 1. Hero */}
        <section className="hcl-hero" aria-label={`${categoryName} Hero`}>
          <img src={heroImage} alt={heroAlt} className="hcl-hero-bg" />
          <div className="hcl-hero-scrim" aria-hidden="true" />

          <div className="hcl-wrap" style={{ width: "100%" }}>
            <div className="hcl-hero-inner">
              <span className="hcl-badge">
                <Sparkles size={12} />
                <span>{badgeText}</span>
              </span>
              <h1 className="hcl-hero-title">{heroTitle}</h1>
              <p className="hcl-hero-sub">{heroSubtitle}</p>

              <div className="hcl-hero-actions">
                <button
                  type="button"
                  className="hcl-btn-yellow"
                  onClick={scrollToServices}
                >
                  <span>Explore Services</span>
                  <ArrowRight size={16} />
                </button>

                <div className="hcl-search-box">
                  <Search size={16} color="#71717a" aria-hidden="true" />
                  <input
                    type="text"
                    placeholder={searchPlaceholder}
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    aria-label={searchPlaceholder}
                  />
                  {serviceSearch && (
                    <button
                      type="button"
                      onClick={() => setServiceSearch("")}
                      style={{
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        color: "#52525b",
                      }}
                      aria-label="Clear search"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Active Services */}
        <section
          id="category-services-list"
          className="hcl-section"
          aria-label={`${categoryName} Services`}
        >
          <div className="hcl-wrap">
            <div className="hcl-section-head">
              <span className="hcl-kicker">Available Services</span>
              <h2 className="hcl-title">{catalogueTitle}</h2>
              <p className="hcl-sub">{catalogueSubtitle}</p>
            </div>

            {loadingServices ? (
              <p style={{ color: "#71717a", fontSize: 14.5 }}>
                Loading {categoryName} services...
              </p>
            ) : servicesError ? (
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: 14,
                }}
              >
                {servicesError}
              </div>
            ) : filteredServices.length === 0 ? (
              <div
                style={{
                  padding: 28,
                  borderRadius: 14,
                  background: "#fafafa",
                  border: "1px solid #e4e4e7",
                  textAlign: "center",
                  color: "#52525b",
                  fontSize: 14.5,
                }}
              >
                {serviceSearch.trim()
                  ? `No active ${categoryName} services matched "${serviceSearch}".`
                  : `No active ${categoryName} services are currently listed.`}
              </div>
            ) : (
              <div className="hcl-grid">
                {filteredServices.map((svc) => (
                  <article key={svc.id} className="hcl-card">
                    <img
                      src={svc.image}
                      alt={svc.name}
                      className="hcl-card-img"
                      loading="lazy"
                    />
                    <div className="hcl-card-body">
                      <h3>{svc.name}</h3>
                      <p>
                        {svc.description || "View full service scope and details."}
                      </p>
                      <div>
                        <Link
                          to={`/services/${svc.slug}`}
                          className="hcl-btn-yellow"
                          style={{ width: "100%" }}
                        >
                          <span>Explore Service</span>
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. Published Curated Providers (only shown when available) */}
        {providers.length > 0 && (
          <section
            className="hcl-section hcl-section-warm"
            aria-label={`${categoryName} Professionals`}
          >
            <div className="hcl-wrap">
              <div className="hcl-section-head">
                <span className="hcl-kicker">Curated Professionals</span>
                <h2 className="hcl-title">{providersTitle}</h2>
                <p className="hcl-sub">{providersSubtitle}</p>
              </div>

              <div className="hcl-grid">
                {providers.map((pro) => {
                  const imgUrl = resolveCuratedImageUrl(pro.profileImage);
                  return (
                    <article key={pro._id} className="hcl-card">
                      {imgUrl && (
                        <img
                          src={imgUrl}
                          alt={pro.fullName}
                          className="hcl-card-img"
                          style={{ objectPosition: "center top" }}
                          loading="lazy"
                        />
                      )}
                      <div className="hcl-card-body">
                        <h3>{pro.fullName}</h3>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#854d0e" }}>
                          {pro.profession}
                        </div>
                        {pro.location && (
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 5,
                              fontSize: 12.5,
                              color: "#71717a",
                            }}
                          >
                            <MapPin size={13} />
                            <span>{pro.location}</span>
                          </div>
                        )}
                        <p>
                          {pro.shortDescription ||
                            "View professional profile on HireHaat."}
                        </p>
                        <div>
                          <Link
                            to={`/professionals/${pro.slug}`}
                            className="hcl-btn-outline"
                            style={{ width: "100%" }}
                          >
                            <span>View Profile</span>
                            <ArrowRight size={15} />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 4. Why Choose HireHaat */}
        {whyCards.length > 0 && (
          <section className="hcl-section" aria-label={`Why Choose HireHaat for ${categoryName}`}>
            <div className="hcl-wrap">
              <div className="hcl-section-head">
                <span className="hcl-kicker">Why HireHaat</span>
                <h2 className="hcl-title">Built for Clear Discovery</h2>
              </div>

              <div className="hcl-grid">
                {whyCards.map((card) => (
                  <article key={card.title} className="hcl-card" style={{ padding: 22 }}>
                    <ShieldCheck size={22} color="#111111" style={{ marginBottom: 10 }} />
                    <h3 style={{ margin: "0 0 8px", fontSize: 17 }}>{card.title}</h3>
                    <p style={{ margin: 0, fontSize: 14, color: "#52525b", lineHeight: 1.6 }}>
                      {card.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. FAQs */}
        {faqs.length > 0 && (
          <section className="hcl-section hcl-section-warm" aria-label={`${categoryName} FAQs`}>
            <div className="hcl-wrap" style={{ maxWidth: 820 }}>
              <div className="hcl-section-head">
                <span className="hcl-kicker">FAQ</span>
                <h2 className="hcl-title">{categoryName} Questions</h2>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      style={{
                        background: isOpen ? "#fefce8" : "#ffffff",
                        border: `1px solid ${isOpen ? "#facc15" : "#e4e4e7"}`,
                        borderRadius: 12,
                        overflow: "hidden",
                      }}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId((p) => (p === faq.id ? "" : faq.id))}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                          padding: "15px 18px",
                          background: "transparent",
                          border: "none",
                          textAlign: "left",
                          fontWeight: 700,
                          fontSize: 15,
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
                            padding: "0 18px 16px",
                            fontSize: 14,
                            color: "#3f3f46",
                            lineHeight: 1.6,
                          }}
                        >
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 6. Final CTA */}
        <section
          className="hcl-section"
          style={{ background: "#111111", color: "#ffffff", textAlign: "center" }}
          aria-label="Explore All Services"
        >
          <div className="hcl-wrap" style={{ maxWidth: 620 }}>
            <h2 style={{ margin: 0, fontSize: "clamp(24px, 3.2vw, 34px)", fontWeight: 800 }}>
              {ctaTitle}
            </h2>
            <p style={{ margin: "12px 0 24px", fontSize: 15.5, color: "#d4d4d8", lineHeight: 1.6 }}>
              {ctaSubtitle}
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/services" className="hcl-btn-yellow">
                <span>Explore All Services</span>
                <ArrowRight size={16} />
              </Link>
              <Link to="/contact" className="hcl-btn-outline">
                <span>Contact Us</span>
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
