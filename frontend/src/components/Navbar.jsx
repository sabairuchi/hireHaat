import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { fetchPublicCatalogue, resolveCatalogueImageUrl } from "../services/catalogueService";
import {
  Search,
  MapPin,
  ChevronDown,
  Menu,
  X,
  User,
  Briefcase
} from "lucide-react";
import "./Navbar.css";

const defaultLocalities = [
  "Najafgarh, New Delhi",
  "Dwarka Sector 12, New Delhi",
  "Janakpuri, New Delhi",
  "Uttam Nagar, New Delhi",
  "Rohini Sector 9, New Delhi",
  "Gurugram Sector 29",
];

export default function Navbar({
  searchQuery = "",
  setSearchQuery = () => { },
  selectedLocality = "Najafgarh, New Delhi",
  setSelectedLocality = () => { },
  localities = defaultLocalities,
  onLoginClick = () => { },
  onBecomeProClick = () => { },
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [catalogueServices, setCatalogueServices] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const searchWrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 200);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const loadCatalogueForSearch = () => {
    setSearchLoading(true);
    setSearchError("");
    fetchPublicCatalogue()
      .then(({ services }) => {
        setCatalogueServices(Array.isArray(services) ? services : []);
      })
      .catch(() => {
        setSearchError("Unable to load services.");
      })
      .finally(() => {
        setSearchLoading(false);
      });
  };

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const q = String(debouncedQuery || "").trim().toLowerCase();
  const matchingServices = q
    ? catalogueServices
      .filter((s) => {
        const nameMatch = String(s.name || "").toLowerCase().includes(q);
        const catName = typeof s.category === "object" ? s.category?.name : s.category;
        const catMatch = String(catName || "").toLowerCase().includes(q);
        return nameMatch || catMatch;
      })
      .slice(0, 8)
    : [];

  // Monitor scroll for refined sticky shadow
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest(".locality-selector-box")) {
        setLocationOpen(false);
      }
    };

    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, []);

  return (
    <header className={`hirehaat-sticky-header ${isScrolled ? "is-scrolled" : ""}`}>
      {/* ========================================================
          TOP UTILITY NAVBAR (Logo, Locality, Search, Provider, Login)
          ======================================================== */}
      <div className="main-navbar-row">
        <div className="navbar-content-container">
          {/* LEFT: HireHaat Logo & Locality */}
          <div className="navbar-left-section">
            <a href="/" className="hirehaat-brandmark" aria-label="HireHaat Homepage">
              <span className="brand-hire">Hire</span>
              <span className="brand-haat-badge">Haat</span>
            </a>

            {/* Locality Selector Dropdown */}
            <div className="locality-selector-box">
              <button
                type="button"
                className="locality-trigger-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setLocationOpen(!locationOpen);
                }}
                aria-expanded={locationOpen}
                aria-label="Select location"
              >
                <MapPin size={16} className="loc-pin-icon" />
                <span className="loc-current-text">{selectedLocality}</span>
                <ChevronDown size={14} className={`loc-chevron ${locationOpen ? "rotate" : ""}`} />
              </button>

              {locationOpen && (
                <div className="locality-popover">
                  <div className="popover-heading">Service Location</div>
                  <div className="popover-options-list">
                    {localities.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        className={`popover-option-item ${selectedLocality === loc ? "selected" : ""}`}
                        onClick={() => {
                          setSelectedLocality(loc);
                          setLocationOpen(false);
                        }}
                      >
                        <MapPin size={14} />
                        <span>{loc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CENTER: Wide Search Bar */}
          <div className="navbar-center-section" ref={searchWrapRef} style={{ position: "relative" }}>
            <div className="search-bar-shell">
              <Search size={18} className="search-leading-icon" />
              <input
                type="text"
                placeholder="Search for services like AC repair, Deep Cleaning..."
                value={searchQuery}
                onFocus={() => {
                  setSearchFocused(true);
                  if (catalogueServices.length === 0 && !searchLoading) {
                    loadCatalogueForSearch();
                  }
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                  setActiveIndex(-1);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearchFocused(false);
                  } else if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      matchingServices.length > 0 ? (prev + 1) % matchingServices.length : -1
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      matchingServices.length > 0
                        ? (prev - 1 + matchingServices.length) % matchingServices.length
                        : -1
                    );
                  } else if (e.key === "Enter") {
                    if (activeIndex >= 0 && matchingServices[activeIndex]) {
                      e.preventDefault();
                      setSearchFocused(false);
                      navigate(`/services/${matchingServices[activeIndex].slug}`);
                    } else if (q) {
                      e.preventDefault();
                      setSearchFocused(false);
                      navigate(`/services?search=${encodeURIComponent(q)}`);
                    }
                  }
                }}
                className="search-text-input"
                aria-label="Search for services"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-reset-btn"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveIndex(-1);
                  }}
                  aria-label="Clear search text"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {searchFocused && q.length > 0 && (
              <div
                role="listbox"
                aria-label="Service search suggestions"
                style={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  left: 0,
                  right: 0,
                  background: "#ffffff",
                  border: "1px solid #e4e4e7",
                  borderRadius: 14,
                  boxShadow: "0 16px 40px rgba(0,0,0,0.14)",
                  zIndex: 1200,
                  maxHeight: 340,
                  overflowY: "auto",
                  padding: 6,
                }}
              >
                {searchLoading ? (
                  <div style={{ padding: 12, fontSize: 13, color: "#71717a" }}>
                    Searching services...
                  </div>
                ) : searchError ? (
                  <div style={{ padding: 12, fontSize: 13, color: "#991b1b", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{searchError}</span>
                    <button
                      type="button"
                      onClick={loadCatalogueForSearch}
                      style={{ border: "none", background: "#facc15", padding: "4px 10px", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}
                    >
                      Retry
                    </button>
                  </div>
                ) : matchingServices.length === 0 ? (
                  <div style={{ padding: 12, fontSize: 13, color: "#71717a" }}>
                    No services found for &ldquo;{debouncedQuery}&rdquo;.
                  </div>
                ) : (
                  matchingServices.map((s, idx) => {
                    const catName = typeof s.category === "object" ? s.category?.name : s.category;
                    const img = resolveCatalogueImageUrl(s.image);
                    return (
                      <button
                        key={s._id || s.slug}
                        type="button"
                        role="option"
                        aria-selected={idx === activeIndex}
                        onClick={() => {
                          setSearchFocused(false);
                          navigate(`/services/${s.slug}`);
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "8px 10px",
                          border: "none",
                          borderRadius: 10,
                          background: idx === activeIndex ? "#fef9c3" : "transparent",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        {img && (
                          <img
                            src={img}
                            alt={s.name}
                            style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13.5, color: "#111111" }}>{s.name}</div>
                          {catName && <div style={{ fontSize: 11.5, color: "#71717a" }}>{catName}</div>}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* RIGHT: Actions & Mobile Hamburger */}
          <div className="navbar-right-section">
            <a
              href="#become-a-pro"
              className="action-btn-pro"
              onClick={(e) => {
                if (onBecomeProClick) {
                  e.preventDefault();
                  onBecomeProClick();
                }
              }}
            >
              <Briefcase size={15} className="pro-btn-icon" />
              <span>Become a Provider</span>
            </a>

            <button
              type="button"
              className="action-btn-login"
              onClick={onLoginClick}
            >
              <User size={15} className="login-btn-icon" />
              <span>Login</span>
            </button>

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              className="mobile-hamburger-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="mobile-menu-drawer">
            <div className="mobile-locality-picker">
              <span className="mobile-picker-label">Current City:</span>
              <button
                type="button"
                className="mobile-locality-btn"
                onClick={() => setLocationOpen(!locationOpen)}
              >
                <MapPin size={15} />
                <span>{selectedLocality}</span>
              </button>
            </div>

            <div className="mobile-actions-list">
              <a
                href="#become-a-pro"
                className="mobile-action-link pro"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onBecomeProClick();
                }}
              >
                <Briefcase size={16} />
                <span>Become a Provider</span>
              </a>
              <button
                type="button"
                className="mobile-action-link login"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLoginClick();
                }}
              >
                <User size={16} />
                <span>Login to Account</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
