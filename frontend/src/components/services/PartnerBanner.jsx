import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import partnerMalePro from "../../assets/partner-male-pro.jpg";

export default function PartnerBanner({ sectionRef, isVisible }) {
  return (
    <section className="as-partner-section" aria-label="Become a Service Partner">
      <div
        ref={sectionRef}
        className={`as-partner-banner as-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <div>
          <span className="as-partner-kicker">Partner With HireHaat</span>
          <h2>Turn Your Skills Into Opportunities.</h2>
          <p>
            Join HireHaat as a verified service professional, reach customers in your
            local area, and grow your independent business.
          </p>
          <Link to="/provider/register" className="as-partner-cta">
            <span>Become a Service Partner</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="as-partner-photo">
          <img
            src={partnerMalePro}
            alt="Indian service technician in yellow HireHaat uniform"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
