export default function ServiceIntroSplit({
  service,
  introHeading,
  introDescription,
  sectionRef,
  isVisible,
}) {
  return (
    <section
      id="service-overview"
      className="sd-intro-section"
      aria-label="Service Introduction"
    >
      <div className="sd-wrap">
        <div
          ref={sectionRef}
          className={`sd-intro-grid sd-reveal ${isVisible ? "is-visible" : ""}`}
        >
          <div className="sd-intro-media-wrap">
            <div className="sd-decor-circle-1" aria-hidden="true" />
            <div className="sd-decor-circle-2" aria-hidden="true" />

            <div className="sd-intro-img-mask">
              <img src={service.image} alt={service.name} />
              <span className="sd-floating-img-label">{service.category}</span>
            </div>
          </div>

          <div className="sd-intro-copy">
            <span className="sd-kicker">Service Overview</span>
            <h2 className="sd-section-heading">{introHeading}</h2>
            <p className="sd-intro-desc">{introDescription}</p>

            <div className="sd-info-panel">
              <strong>Catalogue Details</strong>
              <p>
                Category: {service.category}
                {service.variants?.length > 0
                  ? ` • Options: ${service.variants.join(", ")}`
                  : ""}
              </p>
              <p>
                Live provider pricing and online booking schedules will be connected in
                upcoming backend milestones.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
