import { useRef, useState, useEffect, useCallback } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  fetchPublicCatalogue,
  resolveCatalogueImageUrl,
  resolveServiceFallbackImage,
} from "../services/catalogueService";
import "./MostBookedServices.css";

function formatServicePrice(service) {
  if (service?.pricingType === "quotation") return "Quotation-based";
  if (service?.pricingType === "fixed" && service?.basePrice != null && Number(service.basePrice) >= 0) {
    return `₹${Number(service.basePrice).toLocaleString("en-IN")}`;
  }
  return "Price unavailable";
}

export default function MostBookedServices({
  onServiceClick = () => {},
  onViewAllClick = () => {},
}) {
  const trackRef = useRef(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { services: list } = await fetchPublicCatalogue();
      const activeList = Array.isArray(list) ? list : [];
      const popular = activeList.filter((s) => s.isPopular);
      setServices(popular.length > 0 ? popular : activeList.slice(0, 8));
    } catch {
      setError("Unable to load popular services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublicCatalogue()
      .then(({ services: list }) => {
        if (!active) return;
        const activeList = Array.isArray(list) ? list : [];
        const popular = activeList.filter((s) => s.isPopular);
        setServices(popular.length > 0 ? popular : activeList.slice(0, 8));
      })
      .catch(() => {
        if (active) setError("Unable to load popular services.");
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

    // Scroll by ~80% of visible viewport width for crisp multi-card paging
    const scrollAmount = Math.max(track.clientWidth * 0.82, 280);
    track.scrollBy({
      left: direction === "next" ? scrollAmount : -scrollAmount,
      behavior: "smooth",
    });
  };

  const handleCardKeyDown = (event, service) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onServiceClick(service);
    }
  };


  return (
    <section
      className="most-booked-section"
      id="most-booked-services"
      aria-label="Most Booked Services"
    >
      <div className="mbs-container">
        {/* Section Heading Row */}
        <div className="mbs-header">
          <div className="mbs-header-left">
            <div className="mbs-title-row">
              <h2 className="mbs-heading">Most Booked Services</h2>
            </div>
            <p className="mbs-subtitle">
              Discover the services customers love the most.
            </p>
          </div>

          <div className="mbs-header-actions">
            <a
              href="#all-services"
              className="mbs-view-all-link"
              onClick={(e) => {
                e.preventDefault();
                onViewAllClick();
              }}
            >
              <span>View All Services</span>
              <ArrowRight size={15} className="mbs-view-all-arrow" />
            </a>

            <div className="mbs-carousel-controls" aria-label="Scroll services">
              <button
                type="button"
                className="mbs-nav-btn"
                onClick={() => scrollTrack("prev")}
                disabled={!canScrollLeft}
                aria-label="Previous services"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="mbs-nav-btn"
                onClick={() => scrollTrack("next")}
                disabled={!canScrollRight}
                aria-label="Next services"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Compact Service Cards Carousel Track */}
        {loading ? (
          <div className="mbs-cards-track">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="mbs-service-card" style={{ minHeight: 280, opacity: 0.6 }}>
                <div className="mbs-card-image-wrap" style={{ background: "#f4f4f5" }} />
                <div className="mbs-card-body">
                  <div style={{ height: 12, width: "50%", background: "#e4e4e7", borderRadius: 6 }} />
                  <div style={{ height: 18, width: "80%", background: "#e4e4e7", borderRadius: 6, marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: "24px 0", textAlign: "center", color: "#52525b" }}>
            <p style={{ margin: "0 0 10px" }}>{error}</p>
            <button type="button" className="mbs-view-all-btn" onClick={loadServices}>
              Retry
            </button>
          </div>
        ) : services.length === 0 ? (
          <div style={{ padding: "24px 0", textAlign: "center", color: "#52525b" }}>
            No popular services are currently available.
          </div>
        ) : (
          <div
            ref={trackRef}
            className="mbs-cards-track"
            onScroll={updateScrollButtons}
          >
            {services.map((service) => {
              const priceLabel = formatServicePrice(service);
              const categoryLabel =
                typeof service.category === "object"
                  ? service.category?.name
                  : service.category || "Service";
              const imgUrl =
                resolveCatalogueImageUrl(service.image) ||
                resolveServiceFallbackImage(service, categoryLabel);

              return (
                <article
                  key={service._id || service.slug}
                  className="mbs-service-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => onServiceClick(service)}
                  onKeyDown={(e) => handleCardKeyDown(e, service)}
                  aria-label={`${service.name} in ${categoryLabel}`}
                >
                  <div className="mbs-card-image-wrap">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={service.name}
                        className="mbs-card-image"
                        loading="lazy"
                        onError={(e) => {
                          const fallback = resolveServiceFallbackImage(
                            { ...service, image: null },
                            categoryLabel
                          );
                          if (fallback && e.currentTarget.src !== fallback) {
                            e.currentTarget.src = fallback;
                          }
                        }}
                      />
                    ) : (
                      <div className="mbs-card-image" style={{ background: "#f4f4f5" }} />
                    )}
                  </div>

                  <div className="mbs-card-body">
                    <span className="mbs-card-category">{categoryLabel}</span>
                    <h3 className="mbs-card-title">{service.name}</h3>

                    <div className="mbs-card-rating-row">
                      <span className="mbs-review-count">
                        {service.estimatedDuration || "Standard service"}
                      </span>
                    </div>

                    <div className="mbs-card-footer">
                      <div className="mbs-price-block">
                        <span className="mbs-price-label">
                          {service.pricingType === "fixed" && service.basePrice != null
                            ? "Starts at"
                            : "Pricing"}
                        </span>
                        <span className="mbs-price-value">{priceLabel}</span>
                      </div>

                      <span className="mbs-card-action">
                        <span className="mbs-action-text">View Details</span>
                        <span className="mbs-action-arrow" aria-hidden="true">
                          <ArrowRight size={14} />
                        </span>
                      </span>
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
