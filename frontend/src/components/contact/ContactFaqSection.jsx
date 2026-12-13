import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { CONTACT_FAQS, FAQ_CATEGORIES } from "../../data/contactFaqData";

export default function ContactFaqSection({ sectionRef, isVisible }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [openFaqId, setOpenFaqId] = useState(1);

  const visibleFaqs = useMemo(() => {
    if (activeCategory === "all") return CONTACT_FAQS;
    return CONTACT_FAQS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const handleCategoryChange = (categoryId) => {
    setActiveCategory(categoryId);
    const firstMatch =
      categoryId === "all"
        ? CONTACT_FAQS[0]
        : CONTACT_FAQS.find((item) => item.category === categoryId);
    setOpenFaqId(firstMatch ? firstMatch.id : null);
  };

  return (
    <section className="cu-faq-section" aria-label="Frequently Asked Questions">
      <div
        ref={sectionRef}
        className={`cu-section-inner cu-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <header className="cu-section-head">
          <h2 className="cu-section-title">Got Questions? We&apos;ve Got Answers.</h2>
          <p className="cu-section-sub">
            Find quick answers to some of the most common questions about HireHaat.
          </p>
        </header>

        <div className="cu-faq-tabs" role="tablist" aria-label="FAQ Categories">
          {FAQ_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.id}
              className={`cu-faq-tab ${activeCategory === cat.id ? "active" : ""}`}
              onClick={() => handleCategoryChange(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="cu-faq-list">
          {visibleFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            const panelId = `faq-panel-${faq.id}`;
            return (
              <div
                key={faq.id}
                className={`cu-faq-item ${isOpen ? "is-open" : ""}`}
              >
                <button
                  type="button"
                  className="cu-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaqId((prev) => (prev === faq.id ? null : faq.id))}
                >
                  <span>{faq.question}</span>
                  <span className="cu-faq-plus" aria-hidden="true">
                    <Plus size={16} />
                  </span>
                </button>

                <div id={panelId} className="cu-faq-panel">
                  <div className="cu-faq-panel-inner">
                    <p className="cu-faq-answer">{faq.answer}</p>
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
