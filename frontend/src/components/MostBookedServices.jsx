import { useRef, useState, useEffect, useCallback } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { mostBookedServicesDemo } from "../data/mostBookedData";
import "./MostBookedServices.css";

function formatPrice(amount, currency = "INR") {
  if (amount === null || amount === undefined) return null;
  if (currency === "INR") return `₹${amount.toLocaleString("en-IN")}`;
  return `${currency} ${amount}`;
}

export default function MostBookedServices({
  services = mostBookedServicesDemo,
  onServiceClick = () => { },
  onViewAllClick = () => { },
}) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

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
        <div
          ref={trackRef}
          className="mbs-cards-track"
          onScroll={updateScrollButtons}
        >
          {services.map((service) => {
            const formattedPrice = formatPrice(
              service.startingPrice,
              service.currency
            );

            return (
              <article
                key={service.id}
                className="mbs-service-card"
                role="button"
                tabIndex={0}
                onClick={() => onServiceClick(service)}
                onKeyDown={(e) => handleCardKeyDown(e, service)}
                aria-label={`${service.name} in ${service.category}`}
              >
                {/* Clean Image Frame (No dark overlays or banners) */}
                <div className="mbs-card-image-wrap">
                  <img
                    src={service.image}
                    alt={service.name}
                    className="mbs-card-image"
                    loading="lazy"
                  />
                </div>

                {/* Compact Catalogue Body */}
                <div className="mbs-card-body">
                  <span className="mbs-card-category">{service.category}</span>
                  <h3 className="mbs-card-title">{service.name}</h3>

                  {/* Rating & Review Count */}
                  <div className="mbs-card-rating-row">
                    {service.rating != null ? (
                      <>
                        <span className="mbs-rating-badge">
                          <Star
                            size={12}
                            className="mbs-star-icon"
                            fill="#111111"
                            color="#111111"
                          />
                          <span>{service.rating.toFixed(1)}</span>
                        </span>
                        {service.reviewCount != null && (
                          <span className="mbs-review-count">
                            ({service.reviewCount} reviews)
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="mbs-review-count">New service</span>
                    )}
                  </div>

                  {/* Price & Action Footer */}
                  <div className="mbs-card-footer">
                    <div className="mbs-price-block">
                      {formattedPrice ? (
                        <>
                          <span className="mbs-price-label">Starts at</span>
                          <span className="mbs-price-value">{formattedPrice}</span>
                        </>
                      ) : (
                        <span className="mbs-price-label">View pricing</span>
                      )}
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
      </div>
    </section>
  );
}
