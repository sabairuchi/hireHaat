import { ArrowRight, Filter, Search, X } from "lucide-react";
import { SERVICE_CATEGORIES } from "../../data/allServicesData";

export default function ExploreServicesCatalog({
  categories = SERVICE_CATEGORIES,
  allServices,
  filteredServices,
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  sortBy = "order",
  onSortChange = () => {},
  maxPrice = "",
  onMaxPriceChange = () => {},
  availableOnly = false,
  onAvailableOnlyChange = () => {},
  onClearFilters,
  onViewDetails,
  sectionRef,
  isVisible,
}) {
  const filterItems = [
    { id: "All", label: "All Categories", count: allServices.length },
    ...categories.map((cat) => ({
      id: cat.id,
      label: cat.title,
      count: allServices.filter((svc) => svc.category === cat.id).length,
    })),
  ];

  const hasActiveFilters =
    activeCategory !== "All" ||
    searchQuery.trim().length > 0 ||
    sortBy !== "order" ||
    maxPrice !== "" ||
    availableOnly;

  return (
    <section
      id="explore-all-services"
      className="as-explore-section"
      aria-label="Explore All Services"
    >
      <div
        ref={sectionRef}
        className={`as-section-wrap as-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <div className="as-section-head">
          <div>
            <span className="as-section-kicker">Full Catalogue</span>
            <h2 className="as-section-title">Explore All Services</h2>
            <p className="as-section-sub">
              Filter by category or search by service name to inspect available services.
            </p>
          </div>
        </div>

        {/* Mobile & Tablet Horizontal Category Filter */}
        <div className="as-mobile-filters" role="tablist" aria-label="Category filter">
          {filterItems.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === item.id}
              className={`as-mobile-pill ${activeCategory === item.id ? "active" : ""}`}
              onClick={() => onCategoryChange(item.id)}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <div className="as-explore-layout">
          {/* Desktop Category Filter Sidebar */}
          <aside className="as-filter-sidebar" aria-label="Service Categories">
            <h3 className="as-filter-heading">
              <Filter size={14} />
              <span>Categories</span>
            </h3>
            <div className="as-filter-list">
              {filterItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`as-filter-btn ${activeCategory === item.id ? "active" : ""}`}
                  onClick={() => onCategoryChange(item.id)}
                >
                  <span>{item.label}</span>
                  <span className="as-filter-count">{item.count}</span>
                </button>
              ))}
            </div>
          </aside>

          {/* Main Listing Area */}
          <div>
            <div className="as-listing-toolbar">
              <div className="as-toolbar-search">
                <Search size={16} color="#71717A" aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Filter services by name..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  aria-label="Filter services by name"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="as-hero-search-clear"
                    onClick={() => onSearchChange("")}
                    aria-label="Clear search text"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="as-toolbar-meta" style={{ flexWrap: "wrap", gap: 8 }}>
                <select
                  value={maxPrice}
                  onChange={(e) => onMaxPriceChange(e.target.value)}
                  aria-label="Filter by maximum price"
                  style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #d4d4d8", fontSize: 13 }}
                >
                  <option value="">All Prices</option>
                  <option value="500">Under ₹500</option>
                  <option value="1000">Under ₹1,000</option>
                  <option value="2000">Under ₹2,000</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value)}
                  aria-label="Sort services"
                  style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #d4d4d8", fontSize: 13 }}
                >
                  <option value="order">Sort: Recommended</option>
                  <option value="popular">Sort: Popular</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>

                <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={availableOnly}
                    onChange={(e) => onAvailableOnlyChange(e.target.checked)}
                  />
                  <span>Available Pros Only</span>
                </label>

                <span className="as-result-count" role="status">
                  Showing {filteredServices.length} of {allServices.length} services
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="as-clear-btn"
                    onClick={onClearFilters}
                  >
                    <X size={13} />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            </div>

            {filteredServices.length === 0 ? (
              <div className="as-empty-state">
                <h3>No matching services found</h3>
                <p>
                  Try clearing your search term or switching back to All Categories.
                </p>
                <button type="button" className="as-clear-btn" onClick={onClearFilters}>
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="as-services-grid">
                {filteredServices.map((service) => (
                  <article key={service.id} className="as-svc-card">
                    <div className="as-svc-media">
                      <img src={service.image} alt={service.name} loading="lazy" />
                    </div>
                    <div className="as-svc-body">
                      <span className="as-svc-badge">{service.category}</span>
                      <h3 className="as-svc-title">{service.name}</h3>
                      {service.description && (
                        <p className="as-svc-desc">{service.description}</p>
                      )}
                      {(service.basePrice != null || service.estimatedDuration) && (
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#111111" }}>
                          {service.basePrice != null
                            ? `₹${Number(service.basePrice).toLocaleString("en-IN")}`
                            : service.pricingType === "quotation"
                              ? "Quotation-based"
                              : ""}
                          {service.estimatedDuration ? ` • ${service.estimatedDuration}` : ""}
                        </div>
                      )}
                      <button
                        type="button"
                        className="as-svc-btn"
                        onClick={() => onViewDetails(service)}
                      >
                        <span>View Details</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
