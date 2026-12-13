import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export default function RelatedServicesCarousel({
  services,
  sectionRef,
  isVisible,
}) {
  const navigate = useNavigate();
  const trackRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);

  const scrollByStep = (direction) => {
    trackRef.current?.scrollBy({ left: direction * 300, behavior: "smooth" });
  };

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
    if (Math.abs(delta) > 5) dragState.current.moved = true;
    el.scrollLeft = dragState.current.scrollLeft - delta * 1.2;
  };

  const stopDragging = () => {
    dragState.current.active = false;
    setIsDragging(false);
  };

  return (
    <section className="sd-related-section" aria-label="Related Services">
      <div
        ref={sectionRef}
        className={`sd-wrap sd-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <div className="sd-related-head">
          <div>
            <span className="sd-kicker">Keep Exploring</span>
            <h2 className="sd-section-heading">Related Services</h2>
          </div>

          <div className="sd-carousel-arrows">
            <button
              type="button"
              className="sd-arrow-btn"
              onClick={() => scrollByStep(-1)}
              aria-label="Previous related services"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="sd-arrow-btn"
              onClick={() => scrollByStep(1)}
              aria-label="Next related services"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className={`sd-related-track ${isDragging ? "is-dragging" : ""}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
        >
          {services.map((item) => (
            <article key={item.id} className="sd-related-card">
              <img src={item.image} alt={item.name} loading="lazy" />
              <div className="sd-related-body">
                <span className="as-svc-badge">{item.category}</span>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>
                  {item.name}
                </h3>
                <button
                  type="button"
                  className="sd-related-btn"
                  onClick={() => {
                    if (!dragState.current.moved) {
                      navigate(`/services/${item.slug}`);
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
