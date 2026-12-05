import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, GraduationCap } from "lucide-react";
import { educationServicesData } from "../data/educationServicesData";
import "./EducationServices.css";

function formatStartingPrice(price) {
  if (price === null || price === undefined) return null;
  return `₹${price.toLocaleString("en-IN")}`;
}

export default function EducationServices({
  title = "Learning Starts at Home",
  subtitle = "Personalized learning with dedicated tutors, right at your doorstep.",
  services = educationServicesData,
  onBookService = () => { },
}) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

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

  const hasSampleContent = services.some((item) => item.isSample);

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
        <div
          ref={trackRef}
          className="edu-carousel-track"
          onScroll={updateScrollButtons}
        >
          {services.map((service) => {
            const formattedPrice = formatStartingPrice(service.startingPrice);

            return (
              <article
                key={service.id}
                className="edu-service-card"
                onClick={() => onBookService(service)}
              >
                <div className="edu-card-media">
                  <img
                    src={service.image}
                    alt={service.name}
                    className="edu-card-image"
                    loading="lazy"
                  />
                </div>

                <div className="edu-card-body">
                  <h3 className="edu-card-title">{service.name}</h3>
                  <p className="edu-card-desc">{service.description}</p>

                  {/* Render tutor info or pricing ONLY when actual data is available */}
                  {(service.tutorInfo || formattedPrice) && (
                    <div className="edu-card-meta">
                      {service.tutorInfo && (
                        <span className="edu-tutor-info">{service.tutorInfo}</span>
                      )}
                      {formattedPrice && (
                        <span className="edu-price-info">
                          Starts at <strong>{formattedPrice}</strong>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="edu-card-footer">
                    <button
                      type="button"
                      className="edu-book-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBookService(service);
                      }}
                    >
                      <span>Book Now</span>
                      <ArrowRight size={14} className="edu-book-arrow" />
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
