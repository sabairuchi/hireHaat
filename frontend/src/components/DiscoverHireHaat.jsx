import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import discoverBeautyImg from "../assets/discover-beauty-wellness.jpg";
import discoverCleaningImg from "../assets/discover-home-cleaning.jpg";
import discoverRepairImg from "../assets/electrician-consultation-card.jpg";
import discoverEducationImg from "../assets/science-tutoring-card.jpg";
import "./DiscoverHireHaat.css";

const discoverCategories = [
  {
    id: "dh-beauty",
    label: "Beauty & Wellness",
    image: discoverBeautyImg,
    alt: "Indian female beauty and wellness therapist preparing home salon kit",
    slot: "primary",
  },
  {
    id: "dh-repair",
    label: "Repairing & Maintenance",
    image: discoverRepairImg,
    alt: "Indian electrician inspecting home electrical panel",
    slot: "secondary",
  },
  {
    id: "dh-cleaning",
    label: "Home Cleaning",
    image: discoverCleaningImg,
    alt: "Indian home cleaning professional sanitizing modern kitchen counter",
    slot: "tertiary",
  },
  {
    id: "dh-education",
    label: "Education",
    image: discoverEducationImg,
    alt: "Indian female tutor guiding a student with a home science session",
    slot: "quaternary",
  },
];

export default function DiscoverHireHaat({
  heading = "Discover HireHaat",
  subtitle = "Everything your home needs, all in one place.",
  supportingText = "From everyday home maintenance to personal care and learning, find the right professionals for your needs.",
  ctaLabel = "Explore All Services",
  categories = discoverCategories,
  onExploreAllClick = () => {},
}) {
  const sectionRef = useRef(null);
  const [hasEntered, setHasEntered] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return false;
  });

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
      { threshold: 0.14 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasEntered]);

  return (
    <section
      ref={sectionRef}
      className={`discover-hirehaat-section ${hasEntered ? "is-visible" : ""}`}
      id="discover-hirehaat"
      aria-label="Discover HireHaat"
    >
      <div className="dh-container">
        {/* Left Side: Editorial Heading, Subtitle, Copy & CTA */}
        <div className="dh-left-col">
          <span className="dh-kicker">THE HIREHAAT ECOSYSTEM</span>
          <h2 className="dh-heading">{heading}</h2>
          <p className="dh-subtitle">{subtitle}</p>
          <p className="dh-supporting-text">{supportingText}</p>

          <div className="dh-cta-wrap">
            <button
              type="button"
              className="dh-cta-btn"
              onClick={onExploreAllClick}
            >
              <span>{ctaLabel}</span>
              <span className="dh-cta-icon-badge" aria-hidden="true">
                <ArrowRight size={15} />
              </span>
            </button>
          </div>
        </div>

        {/* Right Side: Asymmetric Editorial Collage with Category Labels */}
        <div className="dh-right-col">
          <div className="dh-collage-canvas">
            <div className="dh-accent-frame" aria-hidden="true" />
            {categories.map((item, idx) => (
              <figure
                key={item.id}
                className={`dh-collage-tile tile-${item.slot}`}
                style={{ "--dh-delay": `${idx * 110}ms` }}
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  className="dh-tile-img"
                  loading="lazy"
                />
                <figcaption className="dh-tile-label">
                  <span className="dh-label-dot" aria-hidden="true" />
                  <span>{item.label}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
