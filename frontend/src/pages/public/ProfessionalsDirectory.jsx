import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Briefcase, MapPin, Search, X } from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import partnerMalePro from "../../assets/partner-male-pro.jpg";
import {
  ALL_SERVICES_CATALOGUE,
  SERVICE_CATEGORIES,
} from "../../data/allServicesData";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  fetchPublicCuratedProviders,
  resolveCuratedImageUrl,
} from "../../services/curatedProviderService";
import "./Professionals.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

export default function ProfessionalsDirectory() {
  const navigate = useNavigate();
  const [navSearch, setNavSearch] = useState("");
  const [selectedLocality, setSelectedLocality] = useState(() => {
    try {
      return (
        window.localStorage.getItem("hirehaat_confirmed_location") ||
        "Najafgarh, New Delhi"
      );
    } catch {
      return "Najafgarh, New Delhi";
    }
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [service, setService] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    fetchPublicCuratedProviders({
      category: category || undefined,
      service: service || undefined,
      search: search.trim() || undefined,
      page,
      limit: 9,
    })
      .then((data) => {
        if (!active) return;
        setErrorMsg("");
        setItems(Array.isArray(data?.items) ? data.items : []);
        setPagination(data?.pagination || { page: 1, total: 0, totalPages: 1 });
      })
      .catch((error) => {
        if (!active) return;
        setErrorMsg(
          extractApiErrorMessage(
            error,
            "Unable to load professionals directory right now."
          )
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, service, search, page]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setService("");
    setPage(1);
  };

  return (
    <div className="pro-page">
      <Navbar
        searchQuery={navSearch}
        setSearchQuery={setNavSearch}
        selectedLocality={selectedLocality}
        setSelectedLocality={setSelectedLocality}
        localities={LOCALITIES}
        onLoginClick={() => navigate("/login")}
        onBecomeProClick={() => navigate("/provider/register")}
      />

      <main>
        <section className="pro-hero" aria-label="Meet the Professionals">
          <div
            className="pro-hero-bg"
            style={{ backgroundImage: `url(${partnerMalePro})` }}
            aria-hidden="true"
          />
          <div className="pro-hero-overlay" aria-hidden="true" />

          <div className="pro-hero-inner">
            <span className="pro-kicker">HireHaat Directory</span>
            <h1>Meet the Professionals Behind Great Service.</h1>
            <p>Explore skilled professionals across the services you need.</p>

            <div className="pro-search-box" role="search">
              <Search size={18} color="#71717A" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search by professional name or profession..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                aria-label="Search professionals by name or profession"
              />
              {search && (
                <button
                  type="button"
                  style={{
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    color: "#71717A",
                    padding: 6,
                  }}
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="pro-dir-section" aria-label="Professionals Listing">
          <div className="pro-wrap">
            <div className="pro-filters-bar">
              <div className="pro-cat-pills" role="tablist" aria-label="Categories">
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === ""}
                  className={`pro-cat-pill ${category === "" ? "active" : ""}`}
                  onClick={() => {
                    setCategory("");
                    setPage(1);
                  }}
                >
                  All Categories
                </button>
                {SERVICE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={category === cat.id}
                    className={`pro-cat-pill ${category === cat.id ? "active" : ""}`}
                    onClick={() => {
                      setCategory(cat.id);
                      setPage(1);
                    }}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>

              <div className="pro-filter-right">
                <select
                  className="pro-service-select"
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by service"
                >
                  <option value="">All Services</option>
                  {ALL_SERVICES_CATALOGUE.map((svc) => (
                    <option key={svc.id} value={svc.name}>
                      {svc.name}
                    </option>
                  ))}
                </select>

                {(search || category || service) && (
                  <button
                    type="button"
                    className="pro-cat-pill"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="pro-state-box">Loading professionals...</div>
            ) : errorMsg ? (
              <div className="pro-state-box" role="alert">
                <p style={{ margin: 0, color: "#B91C1C", fontWeight: 600 }}>
                  {errorMsg}
                </p>
              </div>
            ) : items.length === 0 ? (
              <div className="pro-state-box">
                <h2 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800 }}>
                  No professionals found
                </h2>
                <p style={{ margin: "0 0 16px", color: "#52525B", fontSize: 14 }}>
                  No published curated profiles matched your current filters.
                </p>
                {(search || category || service) && (
                  <button
                    type="button"
                    className="pro-cat-pill active"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="pro-grid">
                  {items.map((pro, idx) => {
                    const imgUrl = resolveCuratedImageUrl(pro.profileImage);
                    return (
                      <article
                        key={pro.slug}
                        className="pro-card"
                        style={{ animationDelay: `${idx * 45}ms` }}
                      >
                        <div className="pro-card-media">
                          {imgUrl ? (
                            <img src={imgUrl} alt={pro.fullName} loading="lazy" />
                          ) : (
                            <span className="pro-initials-fallback">
                              {pro.fullName?.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>

                        <div className="pro-card-body">
                          <span className="pro-cat-tag">{pro.category}</span>
                          <h2 className="pro-card-name">{pro.fullName}</h2>
                          <p className="pro-card-role">{pro.profession}</p>

                          {(pro.experience !== null && pro.experience !== undefined) ||
                          pro.location ? (
                            <div className="pro-card-meta">
                              {pro.experience !== null &&
                                pro.experience !== undefined && (
                                  <span>
                                    <Briefcase size={13} />
                                    <span>{pro.experience} yrs exp</span>
                                  </span>
                                )}
                              {pro.location && (
                                <span>
                                  <MapPin size={13} />
                                  <span>{pro.location}</span>
                                </span>
                              )}
                            </div>
                          ) : null}

                          {pro.shortDescription && (
                            <p className="pro-card-desc">{pro.shortDescription}</p>
                          )}

                          <Link
                            to={`/professionals/${pro.slug}`}
                            className="pro-card-link"
                          >
                            <span>View Profile</span>
                            <ArrowRight size={14} />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="pro-pagination">
                    <button
                      type="button"
                      className="pro-cat-pill"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <span style={{ alignSelf: "center", fontSize: 13.5, fontWeight: 600 }}>
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      className="pro-cat-pill"
                      disabled={page >= pagination.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <Footer
        onNavigateSection={() => navigate("/")}
        onOpenCustomerPortal={() => navigate("/login")}
        onOpenProviderPortal={() => navigate("/provider/login")}
      />
    </div>
  );
}
