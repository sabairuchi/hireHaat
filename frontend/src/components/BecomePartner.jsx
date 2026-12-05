import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarCheck, TrendingUp, Users } from "lucide-react";
import partnerMalePro from "../assets/partner-male-pro.jpg";
import partnerFemalePro from "../assets/partner-female-pro.jpg";
import "./BecomePartner.css";

const defaultBenefits = [
  {
    id: "reach",
    label: "Reach More Customers",
    icon: Users,
  },
  {
    id: "grow",
    label: "Grow Your Business",
    icon: TrendingUp,
  },
  {
    id: "manage",
    label: "Manage Service Bookings",
    icon: CalendarCheck,
  },
];

export default function BecomePartner({
  heading = "Turn Your Skills Into Opportunities.",
  subtitle = "Join HireHaat, connect with customers, and grow your service business.",
  ctaLabel = "Become a Partner",
  benefits = defaultBenefits,
  onBecomePartnerClick = () => {},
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
      className={`become-partner-section ${hasEntered ? "is-visible" : ""}`}
      id="become-a-partner"
      aria-label="Become a Service Partner"
    >
      <div className="bp-ambient-glow" aria-hidden="true" />

      <div className="bp-container">
        {/* Left Column: Heading, Subtitle, Benefits & CTA */}
        <div className="bp-content-col">
          <span className="bp-kicker">PARTNER WITH HIREHAAT</span>
          <h2 className="bp-heading">{heading}</h2>
          <p className="bp-subtitle">{subtitle}</p>

          <ul className="bp-benefits-list">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <li key={benefit.id} className="bp-benefit-item">
                  <span className="bp-benefit-icon-wrap" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <span className="bp-benefit-text">{benefit.label}</span>
                </li>
              );
            })}
          </ul>

          <div className="bp-cta-row">
            <button
              type="button"
              className="bp-cta-btn"
              onClick={onBecomePartnerClick}
            >
              <span>{ctaLabel}</span>
              <ArrowRight size={17} className="bp-cta-arrow" />
            </button>
          </div>
        </div>

        {/* Right Column: Diverse Indian Service Professionals */}
        <div className="bp-visual-col">
          <div className="bp-portraits-pair">
            <figure className="bp-pro-card bp-pro-male">
              <img
                src={partnerMalePro}
                alt="HireHaat male home repair technician in yellow uniform"
                className="bp-pro-img"
                loading="lazy"
              />
            </figure>

            <figure className="bp-pro-card bp-pro-female">
              <img
                src={partnerFemalePro}
                alt="HireHaat female home and wellness professional in black uniform"
                className="bp-pro-img"
                loading="lazy"
              />
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
