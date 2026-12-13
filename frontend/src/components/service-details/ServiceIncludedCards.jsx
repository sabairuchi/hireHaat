import { Layers, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";

const ICON_MAP = {
  layers: Layers,
  sliders: SlidersHorizontal,
  shield: ShieldCheck,
  sparkles: Sparkles,
};

export default function ServiceIncludedCards({ items, sectionRef, isVisible }) {
  return (
    <section
      className="sd-included-section"
      aria-label="What's Included in This Service"
    >
      <div className="sd-wrap">
        <div className="sd-center-head">
          <span className="sd-kicker">Service Highlights</span>
          <h2 className="sd-section-heading">What&apos;s Included in This Service?</h2>
          <p className="sd-center-sub">
            Key details from the current HireHaat catalogue and verified partner setup.
          </p>
        </div>

        <div
          ref={sectionRef}
          className={`sd-included-grid ${isVisible ? "is-visible" : ""}`}
        >
          {items.map((item, idx) => {
            const Icon = ICON_MAP[item.iconName] || Sparkles;
            return (
              <article
                key={item.id}
                className="sd-feature-card"
                style={{ transitionDelay: `${idx * 90}ms` }}
              >
                <span className="sd-feature-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
