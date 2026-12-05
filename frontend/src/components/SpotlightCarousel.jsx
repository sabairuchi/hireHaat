import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from "lucide-react";
import { spotlightBanners } from "../data/spotlightData";
import "./SpotlightCarousel.css";

export default function SpotlightCarousel({ items = spotlightBanners, onCardClick = () => {} }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  const total = items.length;

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // 2. Automatic horizontal sliding every 4.5 seconds (4–5 seconds)
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      handleNext();
    }, 4500);

    return () => clearInterval(timer);
  }, [isPaused, handleNext]);

  // 7. Mobile touch swipe gesture handlers
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;

    // Minimum swipe threshold of 40px
    if (diff > 40) {
      handleNext();
    } else if (diff < -40) {
      handlePrev();
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  // 3. Compute position relative to center: 3 cards visible, center card slightly larger
  const getCardPositionClass = (index) => {
    let diff = (index - currentIndex + total) % total;
    if (diff > total / 2) {
      diff -= total;
    }

    if (diff === 0) return "card-center";
    if (diff === -1) return "card-left";
    if (diff === 1) return "card-right";
    if (diff === -2) return "card-far-left";
    if (diff === 2) return "card-far-right";
    return "card-hidden";
  };

  return (
    <section
      className="spotlight-section"
      aria-label="In the Spotlight Promotional Carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="spotlight-container">
        {/* Section Header */}
        <div className="spotlight-header">
          <div className="spotlight-header-left">
            <span className="spotlight-kicker">
              <Sparkles size={14} className="kicker-sparkle-icon" />
              CURATED PROMOTIONS & DEALS
            </span>
            <h2 className="spotlight-heading">In the Spotlight</h2>
            <p className="spotlight-subheading">
              Exclusive seasonal packages and top-rated home services delivered by certified experts.
            </p>
          </div>

          {/* 5. Functional Navigation Arrows */}
          <div className="spotlight-nav-controls">
            <button
              type="button"
              className="spotlight-arrow-btn prev"
              onClick={handlePrev}
              aria-label="Previous promotional card"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="spotlight-arrow-btn next"
              onClick={handleNext}
              aria-label="Next promotional card"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Carousel Stage (3 cards visible, center card larger) */}
        <div
          className="spotlight-stage"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {items.map((item, index) => {
            const positionClass = getCardPositionClass(index);
            const isCenter = positionClass === "card-center";

            return (
              <article
                key={item.id}
                className={`spotlight-card ${positionClass}`}
                onClick={() => {
                  if (positionClass === "card-left") handlePrev();
                  else if (positionClass === "card-right") handleNext();
                  else if (isCenter && onCardClick) onCardClick(item);
                }}
              >
                {/* 4. Background Image Container with Smooth Zoom on Hover */}
                <div
                  className="spotlight-card-bg"
                  style={{ backgroundImage: `url(${item.image})` }}
                />

                {/* Gradient Contrast Overlay for Text Readability */}
                <div className="spotlight-card-overlay" />

                {/* Card Top Pill Badge */}
                <div className="spotlight-card-top">
                  <span className="spotlight-category-tag">{item.category}</span>
                  {item.badge && <span className="spotlight-promo-badge">{item.badge}</span>}
                </div>

                {/* Card Bottom Content & CTA */}
                <div className="spotlight-card-bottom">
                  <div className="spotlight-price-pill">{item.priceNote}</div>
                  <h3 className="spotlight-card-title">{item.title}</h3>
                  <p className="spotlight-card-tagline">{item.tagline}</p>

                  <div className="spotlight-card-action">
                    <button
                      type="button"
                      className="spotlight-cta-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCardClick(item);
                      }}
                      aria-label={`${item.ctaText} for ${item.title}`}
                    >
                      <span>{item.ctaText}</span>
                      <ArrowRight size={15} className="cta-arrow-icon" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Pagination Dots & Counter */}
        <div className="spotlight-pagination-row">
          <div className="spotlight-dots-track">
            {items.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={`spotlight-dot ${index === currentIndex ? "is-active" : ""}`}
                onClick={() => setCurrentIndex(index)}
                aria-label={`Jump to promotion ${index + 1}: ${item.title}`}
              />
            ))}
          </div>

          <div className="spotlight-counter">
            <span className="current-num">{String(currentIndex + 1).padStart(2, "0")}</span>
            <span className="counter-sep">/</span>
            <span className="total-num">{String(total).padStart(2, "0")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
