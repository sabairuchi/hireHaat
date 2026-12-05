import { useState } from "react";
import { Sparkles, Wrench, House, GraduationCap, ChevronUp, Check } from "lucide-react";
import "./FloatingNav.css";

const navCategories = [
  {
    id: "beauty",
    name: "Beauty & Wellness",
    icon: Sparkles,
  },
  {
    id: "repair",
    name: "Repairing & Maintenance",
    icon: Wrench,
    // Painting is explicitly a subcategory of Repairing & Maintenance
    subcategories: [
      "AC & Appliance",
      "Plumbing",
      "Electrical",
      "Carpentry",
      "Painting",
    ],
  },
  {
    id: "cleaning",
    name: "Home Cleaning",
    icon: House,
  },
  {
    id: "education",
    name: "Education",
    icon: GraduationCap,
  },
];

export default function FloatingNav({
  activeCategory = "Repairing & Maintenance",
  setActiveCategory = () => {},
  activeSubcategory = "Painting",
  setActiveSubcategory = () => {},
}) {
  const [showSubcategories, setShowSubcategories] = useState(false);

  const handleCategoryClick = (category) => {
    setActiveCategory(category.name);

    if (category.id === "repair") {
      // Toggle subcategory expansion for Repairing & Maintenance
      setShowSubcategories((prev) => !prev);
    } else {
      setShowSubcategories(false);
    }
  };

  const handleSubcategorySelect = (e, sub) => {
    e.stopPropagation();
    setActiveSubcategory(sub);
    // Also ensure parent category is selected
    setActiveCategory("Repairing & Maintenance");
  };

  return (
    <div className="floating-nav-container" role="navigation" aria-label="Bottom Services Navigation">
      {/* Subcategory drawer for Repairing & Maintenance (includes Painting) */}
      {showSubcategories && activeCategory === "Repairing & Maintenance" && (
        <div className="floating-subcategories-bar" aria-label="Repairing & Maintenance Subcategories">
          <div className="subcategories-header">
            <span className="subcategories-title">Repairing & Maintenance Subcategories</span>
            <button
              type="button"
              className="subcategories-close-btn"
              onClick={() => setShowSubcategories(false)}
              aria-label="Close subcategories"
            >
              ×
            </button>
          </div>
          <div className="subcategories-chips-scroll">
            {navCategories
              .find((c) => c.id === "repair")
              ?.subcategories.map((sub) => {
                const isSubSelected = activeSubcategory === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    className={`subcat-chip ${isSubSelected ? "is-selected" : ""} ${sub === "Painting" ? "is-highlighted" : ""}`}
                    onClick={(e) => handleSubcategorySelect(e, sub)}
                  >
                    {isSubSelected && <Check size={12} className="subcat-check-icon" />}
                    <span>{sub}</span>
                    {sub === "Painting" && <span className="subcat-badge">Subcategory</span>}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Main Floating Pill Bar */}
      <nav className="floating-nav-pill">
        {navCategories.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.name;
          const hasSubcategories = !!cat.subcategories;

          return (
            <button
              key={cat.id}
              type="button"
              className={`floating-nav-item ${isActive ? "is-active" : ""}`}
              onClick={() => handleCategoryClick(cat)}
              aria-label={cat.name}
              aria-pressed={isActive}
            >
              <div className="floating-icon-wrapper">
                <Icon size={19} className="floating-item-icon" />
                {isActive && <span className="active-dot-accent" />}
              </div>

              <span className="floating-item-label">{cat.name}</span>

              {hasSubcategories && (
                <ChevronUp
                  size={12}
                  className={`subcat-expand-chevron ${showSubcategories && isActive ? "open" : ""}`}
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
