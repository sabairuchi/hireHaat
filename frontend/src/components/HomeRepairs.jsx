import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Plus, Star } from "lucide-react";
import { homeRepairsServicesDemo } from "../data/homeRepairsData";
import "./HomeRepairs.css";

function formatInr(amount) {
  if (amount === null || amount === undefined) return "Price on request";
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function HomeRepairs({
  title = "Home Repairs & Upgrades",
  subtitle = "Quick fixes, installations, and everyday home maintenance by verified pros.",
  seeAllLabel = "See All",
  services = homeRepairsServicesDemo,
  onAddService = () => { },
  onCardClick = () => { },
  onSeeAllClick = () => { },
}) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);

  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });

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

  const hasDemoItems = services.some((s) => s.isDemo);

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
        <div
          ref={trackRef}
          className="hr-carousel-track"
          onScroll={updateScrollState}
        >
          {services.map((service, index) => {
            const activeVariant =
              selectedVariants[service.id] ||
              (service.variants && service.variants[0]) ||
              null;
            const isAdded = !!addedIds[service.id];

            return (
              <article
                key={service.id}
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
                  <img
                    src={service.image}
                    alt={service.name}
                    className="hr-card-image"
                    loading="lazy"
                  />
                </div>

                {/* Card Details */}
                <div className="hr-card-body">
                  <h3 className="hr-card-title">{service.name}</h3>

                  {/* Rating & Estimated Duration */}
                  <div className="hr-meta-line">
                    <span className="hr-rating">
                      <Star
                        size={12}
                        fill="#111111"
                        color="#111111"
                        className="hr-star-icon"
                      />
                      <strong>{service.rating.toFixed(1)}</strong>
                      <span className="hr-reviews">({service.reviewCount})</span>
                    </span>
                    <span className="hr-meta-dot" aria-hidden="true">
                      •
                    </span>
                    <span className="hr-duration">
                      <Clock size={12} />
                      <span>{service.duration}</span>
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
                            handleVariantSelect(e, service.id, variant)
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
                      <span className="hr-price-label">Starts at</span>
                      <span className="hr-price-value">
                        {formatInr(service.startingPrice)}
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
      </div>
    </section>
  );
}
