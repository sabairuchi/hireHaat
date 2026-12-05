import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { exploreBannerData } from "../data/exploreServicesData";
import "./ExploreServices.css";

export default function ExploreServices({
  data = exploreBannerData,
  onExploreClick = () => {},
}) {
  const sectionRef = useRef(null);
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });

  // Trigger fly-up & spread animation once when the banner enters the viewport
  useEffect(() => {
    if (hasEntered) return;

    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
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
      {
        threshold: 0.16,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasEntered]);

  return (
    <section
      ref={sectionRef}
      className="explore-services-section"
      id="explore-services"
      aria-label="Explore Our Services"
    >
      <div className="es-outer-container">
        {/* Single Wide Lavender-Blue Rounded Banner */}
        <div className={`es-banner-card ${hasEntered ? "is-settled" : ""}`}>
          {/* Ambient decorative soft glow */}
          <div className="es-banner-glow" aria-hidden="true" />

          {/* LEFT SIDE: Content & CTA */}
          <div className="es-left-column">
            <span className="es-badge">{data.badge}</span>
            <h2 className="es-heading">{data.title}</h2>
            <p className="es-subtitle">{data.subtitle}</p>
            <p className="es-description">{data.description}</p>

            {/* Small Service Highlights */}
            <ul className="es-highlights-list">
              {data.highlights.map((item) => (
                <li key={item} className="es-highlight-item">
                  <CheckCircle2 size={15} className="es-highlight-icon" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="es-cta-wrap">
              <button
                type="button"
                className="es-primary-btn"
                onClick={() => onExploreClick(null)}
              >
                <span>{data.ctaText}</span>
                <ArrowRight size={17} className="es-btn-arrow" />
              </button>
            </div>
          </div>

          {/* RIGHT SIDE: Single Floating 6-Photo Stack Composition */}
          <div className="es-right-column">
            <div
              className="es-floating-stack"
              aria-label="Service photography collage"
            >
              {data.photos.map((photo, index) => (
                <figure
                  key={photo.id}
                  className={`es-stack-photo slot-${photo.slot}`}
                  style={{ "--photo-delay": `${index * 95}ms` }}
                  onClick={() => onExploreClick(photo)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onExploreClick(photo);
                    }
                  }}
                  aria-label={`Explore ${photo.label}`}
                >
                  <img
                    src={photo.image}
                    alt={photo.label}
                    className="es-stack-img"
                    loading="lazy"
                  />
                  <figcaption className="es-stack-label">
                    {photo.label}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
