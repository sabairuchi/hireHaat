import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, GraduationCap } from "lucide-react";
import {
  fetchPublicCatalogue,
  resolveCatalogueImageUrl,
  resolveServiceFallbackImage,
} from "../services/catalogueService";
import "./EducationServices.css";

function formatServicePrice(service) {
  if (service?.pricingType === "quotation") return "Quotation-based";
  if (service?.pricingType === "fixed" && service?.basePrice != null && Number(service.basePrice) >= 0) {
    return `₹${Number(service.basePrice).toLocaleString("en-IN")}`;
  }
  return "Price unavailable";
}

export default function EducationServices({
  title = "Learning Starts at Home",
  subtitle = "Personalized learning with dedicated tutors, right at your doorstep.",
  onBookService = () => {},
}) {
  const trackRef = useRef(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPublicCatalogue()
      .then(({ services: list }) => {
        if (!active) return;
        const arr = Array.isArray(list) ? list : [];
        setServices(
          arr.filter(
            (s) =>
              s.categorySlug === "education" ||
              String(s.category || "").toLowerCase().includes("education")
          )
        );
      })
      .catch(() => {
        if (active) setError("Unable to load education services.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateScrollButtons = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const { scrollLeft, scrollWidth, clientWidth } = track;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [updateScrollButtons, services.length]);

  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(track.clientWidth * 0.75, 260);
    track.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior: "smooth",
    });
  };

  return (
    <section
      className="education-section"
      id="education-services"
      aria-label="Education Services"
    >
      <div className="edu-container">
        {/* Section Header */}
        <div className="edu-header">
          <div className="edu-header-left">
            <div className="edu-kicker-row">
              <span className="edu-kicker">
                <GraduationCap size={14} className="edu-kicker-icon" />
                EDUCATION SERVICES
              </span>
            </div>
            <h2 className="edu-heading">{title}</h2>
            <p className="edu-subtitle">{subtitle}</p>
          </div>

          <div className="edu-nav-controls" aria-label="Scroll education services">
            <button
              type="button"
              className="edu-arrow-btn"
              onClick={() => scrollTrack("prev")}
              disabled={!canScrollLeft}
              aria-label="Previous tutoring services"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="edu-arrow-btn"
              onClick={() => scrollTrack("next")}
              disabled={!canScrollRight}
              aria-label="Next tutoring services"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Horizontal Carousel */}
        {loading ? (
          <div className="edu-carousel-track">
            {[1, 2, 3].map((n) => (
              <div key={n} className="edu-service-card" style={{ minHeight: 280, opacity: 0.6 }}>
                <div className="edu-card-media" style={{ background: "#f4f4f5" }} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: "20px 0", textAlign: "center", color: "#52525b" }}>{error}</div>
        ) : services.length === 0 ? (
          <div style={{ padding: "20px 0", textAlign: "center", color: "#52525b" }}>
            No education services are currently available.
          </div>
        ) : (
        <div
          ref={trackRef}
          className="edu-carousel-track"
          onScroll={updateScrollButtons}
        >
          {services.map((service) => {
            const priceLabel = formatServicePrice(service);
            const imgUrl =
              resolveCatalogueImageUrl(service.image) ||
              resolveServiceFallbackImage(service, "Education");

            return (
              <article
                key={service._id || service.slug}
                className="edu-service-card"
                onClick={() => onBookService(service)}
              >
                <div className="edu-card-media">
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={service.name}
                      className="edu-card-image"
                      loading="lazy"
                      onError={(e) => {
                        const fallback = resolveServiceFallbackImage(
                          { ...service, image: null },
                          "Education"
                        );
                        if (fallback && e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                    />
                  ) : (
                    <div className="edu-card-image" style={{ background: "#f4f4f5" }} />
                  )}
                </div>

                <div className="edu-card-body">
                  <h3 className="edu-card-title">{service.name}</h3>
                  <p className="edu-card-desc">{service.shortDescription || service.description}</p>

                  <div className="edu-card-meta">
                    <span className="edu-price-info">
                      <strong>{priceLabel}</strong>
                    </span>
                  </div>

                  <div className="edu-card-footer">
                    <button
                      type="button"
                      className="edu-book-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBookService(service);
                      }}
                    >
                      <span>View Details</span>
                      <ArrowRight size={14} className="edu-book-arrow" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )}
      </div>
    </section>
  );
}
