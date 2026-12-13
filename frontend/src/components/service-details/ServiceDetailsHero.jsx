import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ChevronRight, ShieldCheck, Sparkles } from "lucide-react";

export default function ServiceDetailsHero({
  service,
  heroTitleParts,
  heroSubtitle,
  onExploreClick,
}) {
  return (
    <section className="sd-hero" aria-label={service.name}>
      <div
        className="sd-hero-media"
        style={{ backgroundImage: `url(${service.image})` }}
        aria-hidden="true"
      />
      <div className="sd-hero-overlay" aria-hidden="true" />

      <div className="sd-hero-inner">
        <nav className="sd-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/services">All Services</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to={`/services?category=${encodeURIComponent(service.category)}`}>
            {service.category}
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="sd-breadcrumb-current">{service.name}</span>
        </nav>

        <div className="sd-hero-tags">
          <span className="sd-cat-pill">
            <Sparkles size={12} />
            <span>{service.category}</span>
          </span>

          {service.variants?.map((variant) => (
            <span key={variant} className="sd-float-tag">
              <ShieldCheck size={13} />
              <span>{variant}</span>
            </span>
          ))}
        </div>

        <h1 className="sd-hero-title">
          {heroTitleParts.map((part, idx) =>
            part.highlight ? (
              <span key={idx} className="sd-hero-highlight">
                {part.text}
              </span>
            ) : (
              <span key={idx}>{part.text}</span>
            )
          )}
        </h1>

        <div className="sd-hero-accent-line" aria-hidden="true" />
        <p className="sd-hero-sub">{heroSubtitle}</p>

        <div className="sd-hero-actions">
          <button type="button" className="sd-btn-yellow" onClick={onExploreClick}>
            <span>Explore This Service</span>
            <ArrowDown size={16} />
          </button>

          <Link to="/services" className="sd-btn-ghost">
            <span>Browse Other Services</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
