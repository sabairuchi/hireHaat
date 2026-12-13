import { useState } from "react";
import { Plus } from "lucide-react";

export default function ServiceFaqAccordion({ serviceName, faqs, sectionRef, isVisible }) {
  const [openId, setOpenId] = useState(faqs[0]?.id || null);

  return (
    <section className="sd-faq-section" aria-label="Service Frequently Asked Questions">
      <div className={`sd-wrap sd-reveal ${isVisible ? "is-visible" : ""}`} ref={sectionRef}>
        <div className="sd-center-head">
          <span className="sd-kicker">Common Questions</span>
          <h2 className="sd-section-heading">Questions About {serviceName}</h2>
          <p className="sd-center-sub">
            Clear answers based on the current HireHaat catalogue and onboarding setup.
          </p>
        </div>

        <div className="sd-faq-list">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;
            const panelId = `sd-faq-${faq.id}`;
            return (
              <div key={faq.id} className={`sd-faq-item ${isOpen ? "is-open" : ""}`}>
                <button
                  type="button"
                  className="sd-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId((prev) => (prev === faq.id ? null : faq.id))}
                >
                  <span>{faq.question}</span>
                  <span className="sd-faq-plus" aria-hidden="true">
                    <Plus size={16} />
                  </span>
                </button>

                <div id={panelId} className="sd-faq-panel">
                  <div className="sd-faq-panel-inner">
                    <p className="sd-faq-answer">{faq.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
