import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Plus } from "lucide-react";
import {
  fetchPublicCatalogue,
  resolveCatalogueImageUrl,
  resolveServiceFallbackImage,
} from "../services/catalogueService";
import "./HomeRepairs.css";

function formatServicePrice(service) {
  if (service?.pricingType === "quotation") return "Quotation-based";
  if (service?.pricingType === "fixed" && service?.basePrice != null && Number(service.basePrice) >= 0) {
    return `₹${Number(service.basePrice).toLocaleString("en-IN")}`;
  }
  return "Price unavailable";
}

export default function HomeRepairs({
  title = "Home Repairs & Upgrades",
  subtitle = "Quick fixes, installations, and everyday home maintenance by verified pros.",
  seeAllLabel = "See All",
  onAddService = () => {},
  onCardClick = () => {},
  onSeeAllClick = () => {},
}) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchPublicCatalogue()
      .then(({ services: list }) => {
        if (!active) return;
        const arr = Array.isArray(list) ? list : [];
        setServices(
          arr.filter(
            (s) =>
              s.categorySlug === "repairing-maintenance" ||
              String(s.category || "").toLowerCase().includes("repairing")
          )
        );
      })
      .catch(() => {
        if (active) setError("Unable to load repairing & maintenance services.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [hasEntered, setHasEntered] = useState(true);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [addedIds, setAddedIds] = useState({});
  const [selectedVariants, setSelectedVariants] = useState({});

  // Trigger subtle entrance animation when section enters viewport
  useEffect(() => {
    if (hasEntered) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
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
      { threshold: 0.12 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasEntered]);

  const updateScrollState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const { scrollLeft, scrollWidth, clientWidth } = track;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [updateScrollState, services.length]);

  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(track.clientWidth * 0.82, 260);
    track.scrollBy({
      left: direction === "next" ? distance : -distance,
      behavior: "smooth",
    });
  };

  const handleVariantSelect = (e, serviceId, variant) => {
    e.stopPropagation();
    setSelectedVariants((prev) => ({ ...prev, [serviceId]: variant }));
  };

  const handleAddClick = (e, service) => {
    e.stopPropagation();
    const chosenVariant =
      selectedVariants[service.id] ||
      (service.variants && service.variants[0]) ||
      null;

    setAddedIds((prev) => ({ ...prev, [service.id]: true }));
    onAddService({ ...service, selectedVariant: chosenVariant });
  };

  return (
    <section
      ref={sectionRef}
      className={`home-repairs-section ${hasEntered ? "is-visible" : ""}`}
      id="home-repairs-upgrades"
      aria-label={title}
    >
      <div className="hr-container">
        {/* Upper Header: Heading/Subtitle Left, See All + Arrows Right */}
        <div className="hr-header">
          <div className="hr-header-left">
            <div className="hr-title-row">
              <h2 className="hr-heading">{title}</h2>
            </div>
            <p className="hr-subtitle">{subtitle}</p>
          </div>

          <div className="hr-header-right">
            <a
              href="#all-repairs"
              className="hr-see-all-link"
              onClick={(e) => {
                e.preventDefault();
                onSeeAllClick();
              }}
            >
              <span>{seeAllLabel}</span>
              <ArrowRight size={15} className="hr-see-all-arrow" />
            </a>

            <div className="hr-nav-arrows" aria-label="Scroll services">
              <button
                type="button"
                className="hr-arrow-btn"
                onClick={() => scrollTrack("prev")}
                disabled={!canScrollLeft}
                aria-label="Scroll left"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="hr-arrow-btn"
                onClick={() => scrollTrack("next")}
                disabled={!canScrollRight}
                aria-label="Scroll right"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Carousel Track (~5 cards on desktop) */}
        {loading ? (
          <div className="hr-carousel-track">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="hr-service-card" style={{ minHeight: 280, opacity: 0.6 }}>
                <div className="hr-card-image-box" style={{ background: "#f4f4f5" }} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: "20px 0", textAlign: "center", color: "#52525b" }}>{error}</div>
        ) : services.length === 0 ? (
          <div style={{ padding: "20px 0", textAlign: "center", color: "#52525b" }}>
            No repairing &amp; maintenance services are currently available.
          </div>
        ) : (
        <div
          ref={trackRef}
          className="hr-carousel-track"
          onScroll={updateScrollState}
        >
          {services.map((service, index) => {
            const sid = service._id || service.slug;
            const activeVariant =
              selectedVariants[sid] ||
              (service.variants && service.variants[0]) ||
              null;
            const isAdded = !!addedIds[sid];
            const imgUrl =
              resolveCatalogueImageUrl(service.image) ||
              resolveServiceFallbackImage(service, "Repairing & Maintenance");

            return (
              <article
                key={sid}
                className="hr-service-card"
                style={{ "--stagger-delay": `${Math.min(index * 55, 360)}ms` }}
                role="button"
                tabIndex={0}
                onClick={() =>
                  onCardClick({ ...service, selectedVariant: activeVariant })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onCardClick({ ...service, selectedVariant: activeVariant });
                  }
                }}
              >
                {/* Rounded Image Frame */}
                <div className="hr-card-image-box">
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={service.name}
                      className="hr-card-image"
                      loading="lazy"
                      onError={(e) => {
                        const fallback = resolveServiceFallbackImage(
                          { ...service, image: null },
                          "Repairing & Maintenance"
                        );
                        if (fallback && e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                    />
                  ) : (
                    <div className="hr-card-image" style={{ background: "#f4f4f5" }} />
                  )}
                </div>

                {/* Card Details */}
                <div className="hr-card-body">
                  <h3 className="hr-card-title">{service.name}</h3>

                  {/* Estimated Duration */}
                  <div className="hr-meta-line">
                    <span className="hr-duration">
                      <Clock size={12} />
                      <span>{service.estimatedDuration || "Standard duration"}</span>
                    </span>
                  </div>

                  {/* Service Variants */}
                  {service.variants && service.variants.length > 0 && (
                    <div
                      className="hr-variants-row"
                      role="group"
                      aria-label={`${service.name} options`}
                    >
                      {service.variants.map((variant) => (
                        <button
                          key={variant}
                          type="button"
                          className={`hr-variant-chip ${activeVariant === variant ? "is-selected" : ""
                            }`}
                          onClick={(e) =>
                            handleVariantSelect(e, sid, variant)
                          }
                        >
                          {variant}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Starting Price & Yellow Add Button */}
                  <div className="hr-card-footer">
                    <div className="hr-price-wrap">
                      <span className="hr-price-label">
                        {service.pricingType === "fixed" && service.basePrice != null
                          ? "Starts at"
                          : "Pricing"}
                      </span>
                      <span className="hr-price-value">
                        {formatServicePrice(service)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className={`hr-add-btn ${isAdded ? "is-added" : ""}`}
                      onClick={(e) => handleAddClick(e, service)}
                      aria-label={
                        isAdded
                          ? `${service.name} added`
                          : `Add ${service.name}`
                      }
                    >
                      {isAdded ? (
                        <>
                          <Check size={14} strokeWidth={2.6} />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus size={14} strokeWidth={2.6} />
                          <span>Add</span>
                        </>
                      )}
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
