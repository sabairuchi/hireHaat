import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import partnerFemalePro from "../../assets/partner-female-pro.jpg";

export default function ServiceFinalCta({ sectionRef, isVisible }) {
  return (
    <section className="sd-final-cta" aria-label="Explore More on HireHaat">
      <div
        ref={sectionRef}
        className={`sd-final-grid sd-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <div>
          <span className="as-partner-kicker">HireHaat Marketplace</span>
          <h2>Ready to Make Your Home More Comfortable?</h2>
          <p>Explore more services available through HireHaat.</p>
          <div className="sd-final-actions">
            <Link to="/services" className="sd-btn-yellow">
              <span>Explore All Services</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/provider/register" className="sd-btn-ghost">
              <span>Become a Service Partner</span>
            </Link>
          </div>
        </div>

        <div className="sd-final-photo">
          <img
            src={partnerFemalePro}
            alt="HireHaat service professional"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
