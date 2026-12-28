import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { exploreBannerData } from "../data/exploreServicesData";
import { fetchPublicCatalogue } from "../services/catalogueService";
import "./ExploreServices.css";

export default function ExploreServices({
  data = exploreBannerData,
  onExploreClick = () => {},
}) {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const [liveCategories, setLiveCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPublicCatalogue()
      .then(({ categories = [], services = [] }) => {
        if (!active) return;
        const counts = new Map();
        for (const s of services) {
          const key = s.categorySlug || String(s.category || "").toLowerCase();
          if (key) counts.set(key, (counts.get(key) || 0) + 1);
        }
        const mapped = categories.map((cat) => ({
          id: cat._id || cat.slug || cat.id,
          name: cat.title || cat.name || cat.id,
          slug: cat.slug || "",
          count:
            counts.get(cat.slug) ??
            counts.get(String(cat.title || cat.name || "").toLowerCase()) ??
            0,
        }));
        setLiveCategories(mapped);
      })
      .catch(() => {
        if (active) setCatError(true);
      })
      .finally(() => {
        if (active) setCatLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });

  // Trigger fly-up & spread animation once when the banner enters the viewport
  useEffect(() => {
    if (hasEntered) return;

    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setHasEntered(true);
            observer.disconnect();
          }
        });
      },
      {
        threshold: 0.16,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasEntered]);

  return (
    <section
      ref={sectionRef}
      className="explore-services-section"
      id="explore-services"
      aria-label="Explore Our Services"
    >
      <div className="es-outer-container">
        {/* Single Wide Lavender-Blue Rounded Banner */}
        <div className={`es-banner-card ${hasEntered ? "is-settled" : ""}`}>
          {/* Ambient decorative soft glow */}
          <div className="es-banner-glow" aria-hidden="true" />

          {/* LEFT SIDE: Content & CTA */}
          <div className="es-left-column">
            <span className="es-badge">{data.badge}</span>
            <h2 className="es-heading">{data.title}</h2>
            <p className="es-subtitle">{data.subtitle}</p>
            <p className="es-description">{data.description}</p>

            {/* Small Service Highlights */}
            <ul className="es-highlights-list">
              {data.highlights.map((item) => (
                <li key={item} className="es-highlight-item">
                  <CheckCircle2 size={15} className="es-highlight-icon" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Live Active Categories from Backend */}
            {catLoading ? (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    style={{
                      width: 110,
                      height: 30,
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.55)",
                      display: "inline-block",
                    }}
                  />
                ))}
              </div>
            ) : !catError && liveCategories.length > 0 ? (
              <div
                style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}
                aria-label="Active Service Categories"
              >
                {liveCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      navigate(cat.slug ? `/services/${cat.slug}` : "/services")
                    }
                    style={{
                      padding: "6px 12px",
                      borderRadius: 999,
                      border: "1px solid rgba(17,17,17,0.14)",
                      background: "rgba(255,255,255,0.88)",
                      color: "#111111",
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {cat.name}
                    {cat.count > 0 ? ` (${cat.count})` : ""}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="es-cta-wrap">
              <button
                type="button"
                className="es-primary-btn"
                onClick={() => onExploreClick(null)}
              >
                <span>{data.ctaText}</span>
                <ArrowRight size={17} className="es-btn-arrow" />
              </button>
            </div>
          </div>

          {/* RIGHT SIDE: Single Floating 6-Photo Stack Composition */}
          <div className="es-right-column">
            <div
              className="es-floating-stack"
              aria-label="Service photography collage"
            >
              {data.photos.map((photo, index) => (
                <figure
                  key={photo.id}
                  className={`es-stack-photo slot-${photo.slot}`}
                  style={{ "--photo-delay": `${index * 95}ms` }}
                  onClick={() => onExploreClick(photo)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onExploreClick(photo);
                    }
                  }}
                  aria-label={`Explore ${photo.label}`}
                >
                  <img
                    src={photo.image}
                    alt={photo.label}
                    className="es-stack-img"
                    loading="lazy"
                  />
                  <figcaption className="es-stack-label">
                    {photo.label}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
