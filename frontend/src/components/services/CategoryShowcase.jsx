import { ArrowRight } from "lucide-react";
import { SERVICE_CATEGORIES } from "../../data/allServicesData";

export default function CategoryShowcase({
  categories = SERVICE_CATEGORIES,
  activeCategory,
  onSelectCategory,
  sectionRef,
  isVisible,
}) {
  return (
    <section className="as-categories-section" aria-label="Browse by Category">
      <div
        ref={sectionRef}
        className={`as-section-wrap as-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <div className="as-section-head">
          <div>
            <span className="as-section-kicker">Browse by Category</span>
            <h2 className="as-section-title">Four Core Home &amp; Lifestyle Categories</h2>
            <p className="as-section-sub">
              Pick a category to filter the full HireHaat service catalogue below.
            </p>
          </div>
        </div>

        <div className="as-categories-grid">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`as-cat-card ${activeCategory === category.id ? "active" : ""}`}
              onClick={() => onSelectCategory(category.id)}
            >
              <div className="as-cat-media">
                <img src={category.image} alt={category.title} loading="lazy" />
              </div>
              <div className="as-cat-body">
                <h3>{category.title}</h3>
                <p>{category.description}</p>
                <span className="as-cat-action">
                  <span>Explore Services</span>
                  <ArrowRight size={15} />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
