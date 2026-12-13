import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import ServicesHero from "../../components/services/ServicesHero";
import CategoryShowcase from "../../components/services/CategoryShowcase";
import ExploreServicesCatalog from "../../components/services/ExploreServicesCatalog";
import PopularServicesCarousel from "../../components/services/PopularServicesCarousel";
import PartnerBanner from "../../components/services/PartnerBanner";
import {
  ALL_SERVICES_CATALOGUE,
  POPULAR_SERVICES_LIST,
  SERVICE_CATEGORIES,
} from "../../data/allServicesData";
import { fetchPublicCatalogue } from "../../services/catalogueService";
import "./AllServices.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    // Reveal immediately if already within or above the viewport (prevents blank tall mobile sections)
    const rect = el.getBoundingClientRect();
    if (rect.top <= (window.innerHeight || 800) - 20) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: "0px 0px -24px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, visible];
}

export default function AllServices() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState(SERVICE_CATEGORIES);
  const [services, setServices] = useState(ALL_SERVICES_CATALOGUE);

  const initialCategory = useMemo(() => {
    const param = searchParams.get("category");
    return param || "All";
  }, [searchParams]);

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("order");
  const [maxPrice, setMaxPrice] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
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

  const [catRef, catVisible] = useReveal();
  const [expRef, expVisible] = useReveal();
  const [carRef, carVisible] = useReveal();
  const [partRef, partVisible] = useReveal();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublicCatalogue()
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.categories)) {
          setCategories(data.categories);
          setActiveCategory((prev) => {
            if (prev === "All") return "All";
            const stillExists = data.categories.some((c) => c.id === prev);
            return stillExists ? prev : "All";
          });
        }
        if (Array.isArray(data?.services)) {
          setServices(data.services);
        }
      })
      .catch(() => {
        // Keep bundled fallback catalogue if backend is unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  const popularServices = useMemo(() => {
    const flagged = services.filter((svc) => svc.isPopular);
    if (flagged.length > 0) return flagged;
    const activeSlugSet = new Set(services.map((s) => s.slug));
    const fallbackPopular = POPULAR_SERVICES_LIST.filter((s) =>
      activeSlugSet.has(s.slug)
    );
    return fallbackPopular.length > 0 ? fallbackPopular : services.slice(0, 8);
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const maxPriceNum = maxPrice ? Number(maxPrice) : null;

    const list = services.filter((svc) => {
      const matchesCat =
        activeCategory === "All" || svc.category === activeCategory;
      const matchesQuery =
        !q ||
        svc.name.toLowerCase().includes(q) ||
        (svc.description || "").toLowerCase().includes(q);
      const matchesPrice =
        maxPriceNum === null ||
        (svc.basePrice !== null &&
          svc.basePrice !== undefined &&
          Number(svc.basePrice) <= maxPriceNum);
      const matchesAvail = !availableOnly || svc.hasAvailableProvider;
      return matchesCat && matchesQuery && matchesPrice && matchesAvail;
    });

    if (sortBy === "price_asc") {
      return [...list].sort(
        (a, b) => (a.basePrice ?? Number.MAX_SAFE_INTEGER) - (b.basePrice ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => (b.basePrice ?? -1) - (a.basePrice ?? -1));
    }
    if (sortBy === "popular") {
      return [...list].sort((a, b) => Number(b.isPopular) - Number(a.isPopular));
    }
    return list;
  }, [activeCategory, searchQuery, services, sortBy, maxPrice, availableOnly]);

  const scrollToExplore = useCallback(() => {
    document
      .getElementById("explore-all-services")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleSelectCategoryCard = useCallback(
    (categoryId) => {
      setActiveCategory(categoryId);
      scrollToExplore();
    },
    [scrollToExplore]
  );

  const handleHeroSubmit = useCallback(
    (e) => {
      e.preventDefault();
      scrollToExplore();
    },
    [scrollToExplore]
  );

  const handlePickSuggestion = useCallback(
    (term) => {
      setActiveCategory("All");
      setSearchQuery(term);
      scrollToExplore();
    },
    [scrollToExplore]
  );

  const handleClearFilters = useCallback(() => {
    setActiveCategory("All");
    setSearchQuery("");
    setSortBy("order");
    setMaxPrice("");
    setAvailableOnly(false);
  }, []);

  const handleViewDetails = useCallback(
    (service) => {
      if (service?.slug) {
        navigate(`/services/${service.slug}`);
      }
    },
    [navigate]
  );

  return (
    <div className="as-page">
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedLocality={selectedLocality}
        setSelectedLocality={setSelectedLocality}
        localities={LOCALITIES}
        onLoginClick={() => navigate("/login")}
        onBecomeProClick={() => navigate("/provider/register")}
      />

      <main>
        <ServicesHero
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSubmitSearch={handleHeroSubmit}
          onPickSuggestion={handlePickSuggestion}
        />

        <CategoryShowcase
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategoryCard}
          sectionRef={catRef}
          isVisible={catVisible}
        />

        <ExploreServicesCatalog
          categories={categories}
          allServices={services}
          filteredServices={filteredServices}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          maxPrice={maxPrice}
          onMaxPriceChange={setMaxPrice}
          availableOnly={availableOnly}
          onAvailableOnlyChange={setAvailableOnly}
          onClearFilters={handleClearFilters}
          onViewDetails={handleViewDetails}
          sectionRef={expRef}
          isVisible={expVisible}
        />

        <PopularServicesCarousel
          services={popularServices}
          onViewDetails={handleViewDetails}
          sectionRef={carRef}
          isVisible={carVisible}
        />

        <PartnerBanner sectionRef={partRef} isVisible={partVisible} />
      </main>

      <Footer
        onNavigateSection={() => navigate("/")}
        onOpenCustomerPortal={() => navigate("/login")}
        onOpenProviderPortal={() => navigate("/provider/login")}
      />
    </div>
  );
}
