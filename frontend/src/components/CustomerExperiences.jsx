import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { customerExperiencesData } from "../data/customerExperiencesData";
import "./CustomerExperiences.css";

export default function CustomerExperiences({
  testimonials = customerExperiencesData,
}) {
  const [selectedIndex, setSelectedIndex] = useState(
    Math.min(4, Math.max(0, testimonials.length - 1))
  );
  const [isDragging, setIsDragging] = useState(false);

  const trackRef = useRef(null);
  const itemRefs = useRef([]);
  const dragState = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    didDrag: false,
  });

  const total = testimonials?.length || 0;

  const centerPortrait = useCallback((index, instant = false) => {
    const track = trackRef.current;
    const item = itemRefs.current[index];
    if (!track || !item) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const itemCenter = item.offsetLeft + item.offsetWidth / 2;
    const targetLeft = Math.max(0, itemCenter - track.clientWidth / 2);

    track.scrollTo({
      left: targetLeft,
      behavior: instant || prefersReduced ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    if (total === 0) return;
    centerPortrait(selectedIndex);
  }, [selectedIndex, total, centerPortrait]);

  if (total === 0) return null;

  const activeCustomer = testimonials[selectedIndex] || testimonials[0];

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setSelectedIndex((prev) => (prev + 1) % total);
  };

  // Mouse / Pen horizontal click-and-drag (touch uses native momentum swipe)
  const handlePointerDown = (e) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    dragState.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: track.scrollLeft,
      didDrag: false,
    };
  };

  const handlePointerMove = (e) => {
    const state = dragState.current;
    if (!state.active || e.pointerType === "touch") return;
    const track = trackRef.current;
    if (!track) return;

    const deltaX = e.clientX - state.startX;
    if (Math.abs(deltaX) > 6) {
      if (!state.didDrag) {
        state.didDrag = true;
        setIsDragging(true);
      }
      track.scrollLeft = state.startScrollLeft - deltaX;
    }
  };

  const endDrag = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setIsDragging(false);

    // Reset didDrag after the click event cycle finishes
    setTimeout(() => {
      dragState.current.didDrag = false;
    }, 0);
  };

  const handlePortraitClick = (idx) => {
    if (dragState.current.didDrag) return;
    setSelectedIndex(idx);
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (idx + 1) % total;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (idx - 1 + total) % total;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = total - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      setSelectedIndex(nextIdx);
      itemRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      className="customer-experiences-section"
      id="customer-experiences"
      aria-label="Customer Experiences"
    >
      <div className="cx-container">
        {/* Header */}
        <header className="cx-header">
          <div className="cx-kicker-row">
            <span className="cx-kicker">CUSTOMER EXPERIENCES</span>
            {activeCustomer.isSample && (
              <span
                className="cx-sample-badge"
                title="Sample customer stories displayed during development"
              >
                Sample Stories
              </span>
            )}
          </div>
          <h2 className="cx-heading">Real Stories. Happy Homes.</h2>
          <p className="cx-subtitle">
            See what customers experience when they book with HireHaat.
          </p>
        </header>

        {/* Swipeable & Draggable Customer Portrait Carousel */}
        <div className="cx-carousel-shell">
          <div className="cx-stage-glow" aria-hidden="true" />
          <div
            ref={trackRef}
            className={`cx-portraits-track ${isDragging ? "is-dragging" : ""}`}
            role="tablist"
            aria-label="Customer portraits carousel"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
          >
            {testimonials.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              // Preserve organic staggered vertical rhythm across the horizontal track
              const offsetY = idx % 2 === 0 ? "10px" : "-12px";

              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  tabIndex={isSelected ? 0 : -1}
                  aria-selected={isSelected}
                  aria-label={`Read story from ${item.name} about ${item.serviceBooked}`}
                  className={`cx-portrait-btn ${isSelected ? "is-selected" : ""}`}
                  style={{
                    "--avatar-size": `${item.layout?.size || 74}px`,
                    "--offset-y": offsetY,
                    "--float-delay": item.layout?.floatDelay || `${idx * 0.25}s`,
                  }}
                  onClick={() => handlePortraitClick(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  <img
                    src={item.portrait}
                    alt={item.name}
                    className="cx-portrait-img"
                    loading="lazy"
                    draggable={false}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Testimonial Showcase */}
        <div className="cx-testimonial-wrapper">
          <article
            key={activeCustomer.id}
            className="cx-testimonial-card"
            role="tabpanel"
            aria-live="polite"
          >
            <div className="cx-card-top">
              <span className="cx-quote-mark" aria-hidden="true">
                <Quote size={20} fill="#FACC15" color="#FACC15" />
              </span>

              <div className="cx-meta-pills">
                <span className="cx-service-tag">
                  {activeCustomer.serviceBooked}
                </span>
                <span className="cx-customer-name-pill">
                  {activeCustomer.name}
                </span>
              </div>
            </div>

            <blockquote className="cx-quote-text">
              “{activeCustomer.quote}”
            </blockquote>

            <div className="cx-card-footer">
              <div className="cx-step-controls">
                <button
                  type="button"
                  className="cx-step-btn"
                  onClick={handlePrev}
                  aria-label="Previous customer story"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="cx-step-counter">
                  {String(selectedIndex + 1).padStart(2, "0")} /{" "}
                  {String(total).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  className="cx-step-btn"
                  onClick={handleNext}
                  aria-label="Next customer story"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
