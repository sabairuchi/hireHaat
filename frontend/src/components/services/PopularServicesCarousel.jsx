import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export default function PopularServicesCarousel({
  services,
  onViewDetails,
  sectionRef,
  isVisible,
}) {
  const trackRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const scrollByStep = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 300, behavior: "smooth" });
  };

  // Gentle autoplay paused on hover, drag, or reduced motion
  useEffect(() => {
    if (isHovered || isDragging) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: 296, behavior: "smooth" });
      }
    }, 4500);

    return () => window.clearInterval(timer);
  }, [isHovered, isDragging]);

  const handleMouseDown = (e) => {
    const el = trackRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    const el = trackRef.current;
    if (!el || !dragState.current.active) return;
    const x = e.pageX - el.offsetLeft;
    const delta = x - dragState.current.startX;
    if (Math.abs(delta) > 5) {
      dragState.current.moved = true;
    }
    el.scrollLeft = dragState.current.scrollLeft - delta * 1.25;
  };

  const stopDragging = () => {
    dragState.current.active = false;
    setIsDragging(false);
  };

  return (
    <section className="as-carousel-section" aria-label="Popular Services Carousel">
      <div
        ref={sectionRef}
        className={`as-section-wrap as-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <div className="as-section-head">
          <div>
            <span className="as-section-kicker">Featured</span>
            <h2 className="as-section-title">Popular Services</h2>
            <p className="as-section-sub">
              Drag or swipe horizontally to explore standout services across categories.
            </p>
          </div>

          <div className="as-carousel-controls">
            <button
              type="button"
              className="as-carousel-arrow"
              onClick={() => scrollByStep(-1)}
              aria-label="Previous popular services"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="as-carousel-arrow"
              onClick={() => scrollByStep(1)}
              aria-label="Next popular services"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className={`as-carousel-track ${isDragging ? "is-dragging" : ""}`}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => {
            setIsHovered(false);
            stopDragging();
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDragging}
        >
          {services.map((service) => (
            <article key={service.id} className="as-carousel-card">
              <img src={service.image} alt={service.name} loading="lazy" />
              <div className="as-carousel-card-body">
                <span className="as-svc-badge">{service.category}</span>
                <h3 className="as-svc-title">{service.name}</h3>
                <button
                  type="button"
                  className="as-svc-btn"
                  onClick={() => {
                    if (!dragState.current.moved) {
                      onViewDetails(service);
                    }
                  }}
                >
                  <span>View Details</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
