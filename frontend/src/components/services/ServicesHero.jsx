import { Search, Sparkles, X } from "lucide-react";
import serviceConsultationHero from "../../assets/service-consultation-hero.jpg";
import { POPULAR_SEARCH_SUGGESTIONS } from "../../data/allServicesData";

export default function ServicesHero({
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  onPickSuggestion,
}) {
  return (
    <section className="as-hero" aria-label="Find the Right Service">
      <div
        className="as-hero-bg"
        style={{ backgroundImage: `url(${serviceConsultationHero})` }}
        aria-hidden="true"
      />
      <div className="as-hero-overlay" aria-hidden="true" />
      <div className="as-hero-glow" aria-hidden="true" />

      <div className="as-hero-inner">
        <span className="as-hero-kicker">
          <Sparkles size={13} />
          <span>HireHaat Service Catalogue</span>
        </span>

        <h1 className="as-hero-title">Everything You Need, All in One Place.</h1>
        <p className="as-hero-sub">
          Discover trusted professionals for your everyday needs.
        </p>

        <form className="as-hero-search-form" onSubmit={onSubmitSearch} role="search">
          <Search size={19} className="as-hero-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="as-hero-search-input"
            placeholder="Search by service name (e.g. AC Servicing, Hair Spa)..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search services by name"
          />
          {searchQuery && (
            <button
              type="button"
              className="as-hero-search-clear"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
          <button type="submit" className="as-hero-search-btn">
            Search
          </button>
        </form>

        <div className="as-suggestions" aria-label="Popular searches">
          <span className="as-suggestions-label">Popular:</span>
          {POPULAR_SEARCH_SUGGESTIONS.map((term) => (
            <button
              key={term}
              type="button"
              className="as-suggestion-chip"
              onClick={() => onPickSuggestion(term)}
            >
              {term}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
