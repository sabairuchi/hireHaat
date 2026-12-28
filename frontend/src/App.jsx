import { Suspense, lazy, useState, useEffect } from "react";
import {
  ShieldCheck,
  Star,
  CheckCircle2,
  Clock,
  Award,
  Calendar,
  X
} from "lucide-react";
import acTechnicianHero from "./assets/ac-technician-hero.jpg";
import serviceConsultationHero from "./assets/service-consultation-hero.jpg";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import FloatingNav from "./components/FloatingNav";
import SpotlightCarousel from "./components/SpotlightCarousel";
import MostBookedServices from "./components/MostBookedServices";
import HireHaatExperiences from "./components/HireHaatExperiences";
import ExploreServices from "./components/ExploreServices";
import HomeRepairs from "./components/HomeRepairs";
import EducationServices from "./components/EducationServices";
import CustomerExperiences from "./components/CustomerExperiences";
import BecomePartner from "./components/BecomePartner";
import DiscoverHireHaat from "./components/DiscoverHireHaat";
import CinematicIntro from "./components/CinematicIntro";
import Footer from "./components/Footer";
import { useAuth } from "./context/AuthContext";
import CustomerLogin from "./pages/customer/CustomerLogin";
import CustomerRegister from "./pages/customer/CustomerRegister";
const CustomerDashboard = lazy(() => import("./pages/customer/CustomerDashboard"));
import ProviderLogin from "./pages/provider/ProviderLogin";
import ProviderRegister from "./pages/provider/ProviderRegister";
const ProviderDashboard = lazy(() => import("./pages/provider/ProviderDashboard"));
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import VerifyEmail from "./pages/auth/VerifyEmail";
import AdminLogin from "./pages/admin/AdminLogin";
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AboutUs = lazy(() => import("./pages/public/AboutUs"));
const ContactUs = lazy(() => import("./pages/public/ContactUs"));
const AllServices = lazy(() => import("./pages/public/AllServices"));
const ServiceDetails = lazy(() => import("./pages/public/ServiceDetails"));
const PrivacyPolicy = lazy(() => import("./pages/public/PrivacyPolicy"));
const TermsAndConditions = lazy(() => import("./pages/public/TermsAndConditions"));
const RefundPolicy = lazy(() => import("./pages/public/RefundPolicy"));
const HelpCenter = lazy(() => import("./pages/public/HelpCenter"));
const HomeCleaning = lazy(() => import("./pages/public/HomeCleaning"));
const BeautyWellness = lazy(() => import("./pages/public/BeautyWellness"));
const RepairingMaintenance = lazy(() => import("./pages/public/RepairingMaintenance"));
const Education = lazy(() => import("./pages/public/Education"));
const ProfessionalsDirectory = lazy(() => import("./pages/public/ProfessionalsDirectory"));
const ProfessionalDetails = lazy(() => import("./pages/public/ProfessionalDetails"));
import "./index.css";

const slides = [
  {
    tag: "EXPERT AC & APPLIANCE REPAIR",
    title: "Fast, reliable repairs at your doorstep.",
    subtext: "Compare certified technicians, real ratings, and same-day slots.",
    cta: "Explore Technicians →",
    // Candid, natural-light photo of technician servicing wall AC unit with homeowner
    image: acTechnicianHero,
  },
  {
    tag: "PREMIUM HOME DEEP CLEANING",
    title: "Spotless homes, zero effort on your part.",
    subtext: "Eco-friendly equipment, verified maids, and sanitized perfection.",
    cta: "Book Deep Cleaning →",
    image:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=2000&q=85",
  },
  {
    tag: "VERIFIED AT-HOME SERVICES",
    title: "Upfront pricing & verified pros at your doorstep.",
    subtext: "Digital job estimates, 30-day service warranty, and zero hidden costs.",
    cta: "Find Pros Near You →",
    image: serviceConsultationHero,
  },
];

const topPros = [
  {
    id: 1,
    name: "Rajesh Sharma",
    photo:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&h=250&q=80",
    role: "AC & Refrigeration Specialist",
    verified: true,
    rating: 4.9,
    reviews: 142,
    startingPrice: "₹399",
    experience: "9+ yrs exp",
    slots: "Available Today in 45 mins",
    badges: ["Top Rated", "Urban Expert"],
  },
  {
    id: 2,
    name: "Sunita Verma",
    photo:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=250&h=250&q=80",
    role: "Deep Home & Sofa Cleaning",
    verified: true,
    rating: 4.8,
    reviews: 98,
    startingPrice: "₹499",
    experience: "6+ yrs exp",
    slots: "Next slot: 2:30 PM",
    badges: ["Hospital-grade sanitized"],
  },
];

function HomePage() {
  const navigate = useNavigate();
  // Start on Slide index 0 (Expert AC & Appliance Repair with photo)
  const [activeSlide, setActiveSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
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
  const [activeCategory, setActiveCategory] = useState("Repairing & Maintenance");
  const [activeSubcategory, setActiveSubcategory] = useState("Painting");
  const [portalModal, setPortalModal] = useState(null);
  const [selectedService, setSelectedService] = useState(null);

  const localities = [
    "Najafgarh, New Delhi",
    "Dwarka Sector 12, New Delhi",
    "Janakpuri, New Delhi",
    "Uttam Nagar, New Delhi",
    "Rohini Sector 9, New Delhi",
    "Gurugram Sector 29",
  ];

  // Auto-slide every 6 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hirehaat-app">
      {/* 0. Cinematic Opening Experience (Logo Intro -> Radar Location -> Homepage) */}
      <CinematicIntro
        localities={localities}
        initialLocality={selectedLocality}
        onConfirmLocation={(loc) => setSelectedLocality(loc)}
      />

      {/* 1. Sticky Top Utility Navbar (Logo, Locality, Search, Provider, Login) */}
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedLocality={selectedLocality}
        setSelectedLocality={setSelectedLocality}
        localities={localities}
        onLoginClick={() => navigate("/login")}
        onBecomeProClick={() => navigate("/provider/register")}
      />

      {/* 3. HERO SECTION (520px height) */}
      <section className="hero-slider-section">
        {slides.map((slide, idx) => (
          <div
            key={slide.tag}
            className={`hero-slide ${idx === activeSlide ? "active" : ""}`}
            style={{ backgroundImage: `url(${slide.image})` }}
          >
            {/* Dark-to-translucent gradient fade for maximum text readability */}
            <div className="hero-gradient-overlay" />

            {/* Bottom-left Superimposed Content */}
            <div className="hero-content-wrapper">
              <div className="hero-text-block">
                <div className="hero-tag-badge">
                  {slide.tag}
                </div>
                <h1 className="hero-headline">
                  {slide.title}
                </h1>
                <p className="hero-subtext">
                  {slide.subtext}
                </p>
                <div className="hero-cta-row">
                  <button className="primary-cta-btn">
                    <span>{slide.cta}</span>
                  </button>
                  <div className="hero-guarantee">
                    <CheckCircle2 size={16} className="guarantee-icon" />
                    <span>Verified background checks & upfront pricing</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* 4. IN THE SPOTLIGHT PROMOTIONAL CAROUSEL */}
      <SpotlightCarousel onCardClick={() => navigate("/services")} />

      {/* 5. MOST BOOKED SERVICES CATALOGUE */}
      <MostBookedServices
        onServiceClick={(service) => {
          const targetSlug =
            service?.slug === "home-tutoring"
              ? "personal-home-tutor"
              : service?.slug;
          if (targetSlug) {
            navigate(`/services/${targetSlug}`);
          } else {
            navigate("/services");
          }
        }}
        onViewAllClick={() => navigate("/services")}
      />

      {/* 6. HIREHAAT EXPERIENCES VERTICAL VIDEO CAROUSEL */}
      <HireHaatExperiences />

      {/* 7. EXPLORE OUR SERVICES WIDE BANNER WITH FLOATING PHOTO STACK */}
      <ExploreServices onExploreClick={() => navigate("/services")} />

      {/* 8. HOME REPAIRS & UPGRADES HORIZONTAL CAROUSEL */}
      <HomeRepairs
        onAddService={(service) => {
          const slug =
            service?.slug ||
            String(service?.name || "")
              .toLowerCase()
              .trim()
              .replace(/&/g, "and")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "");
          navigate(slug ? `/services/${slug}` : "/services/repairing-maintenance");
        }}
        onCardClick={(service) => {
          const slug =
            service?.slug ||
            String(service?.name || "")
              .toLowerCase()
              .trim()
              .replace(/&/g, "and")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "");
          navigate(slug ? `/services/${slug}` : "/services/repairing-maintenance");
        }}
        onSeeAllClick={() => navigate("/services/repairing-maintenance")}
      />

      {/* 9. EDUCATION SERVICES SECTION */}
      <EducationServices
        onBookService={(service) => {
          const slug =
            service?.slug ||
            String(service?.name || "")
              .toLowerCase()
              .trim()
              .replace(/&/g, "and")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "");
          navigate(slug ? `/services/${slug}` : "/services/education");
        }}
      />

      {/* 10. CUSTOMER EXPERIENCES TESTIMONIAL SECTION */}
      <CustomerExperiences />

      {/* 11. BECOME A SERVICE PARTNER SECTION */}
      <BecomePartner
        onBecomePartnerClick={() => {
          setSelectedService(null);
          navigate("/provider/register");
        }}
      />

      {/* 12. DISCOVER HIREHAAT EDITORIAL SECTION */}
      <DiscoverHireHaat
        onExploreAllClick={() => {
          document
            .getElementById("most-booked-services")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* 13. COMPARE TOP-RATED PROS NEAR YOU SECTION */}
      <section className="pros-section">
        <div className="pros-container">
          <div className="section-header">
            <div className="header-text">
              <div className="section-kicker">
                <span className="kicker-dot" />
                TRANSPARENT DIRECT BOOKING
              </div>
              <h2 className="section-title">
                Compare Top-Rated Pros Near You
              </h2>
              <p className="section-subtitle">
                Certified, vetted professionals serving <strong>{selectedLocality}</strong> with instant scheduling.
              </p>
            </div>
            <div className="view-all-link">
              <a href="#all-pros">View all {activeCategory} pros ({topPros.length * 4}) →</a>
            </div>
          </div>

          {/* Two Horizontal Card Listings with 1px #E5E5E5 borders */}
          <div className="pros-card-grid">
            {topPros.map((pro) => (
              <article key={pro.id} className="pro-horizontal-card">
                <div className="pro-photo-container">
                  <img
                    src={pro.photo}
                    alt={pro.name}
                    className="pro-avatar"
                  />
                  <span className="online-indicator" title="Online now" />
                </div>

                <div className="pro-main-details">
                  <div className="pro-name-row">
                    <h3 className="pro-name">{pro.name}</h3>
                    {pro.verified && (
                      <span className="verified-badge">
                        <CheckCircle2 size={13} className="check-icon" />
                        ✓ Verified ID
                      </span>
                    )}
                  </div>

                  <p className="pro-specialty">{pro.role}</p>

                  <div className="pro-meta-row">
                    <div className="rating-pill">
                      <Star size={13} className="star-icon" fill="#111111" />
                      <strong>{pro.rating}★</strong>
                      <span className="reviews-count">({pro.reviews} reviews)</span>
                    </div>
                    <span className="meta-bullet">•</span>
                    <span className="exp-pill">{pro.experience}</span>
                    <span className="meta-bullet">•</span>
                    <span className="slot-pill">
                      <Clock size={12} />
                      {pro.slots}
                    </span>
                  </div>
                </div>

                <div className="pro-pricing-action">
                  <div className="price-block">
                    <span className="price-label">Starts at</span>
                    <span className="price-value">{pro.startingPrice}</span>
                    <span className="tax-note">Fixed visit fee</span>
                  </div>
                  <button className="book-now-btn">
                    Book Now
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Marketplace Features Trust Strip */}
          <div className="trust-features-strip">
            <div className="trust-feature-item">
              <ShieldCheck size={20} className="trust-icon" />
              <div>
                <strong>Background Verified</strong>
                <p>Govt ID, police records & skill verified</p>
              </div>
            </div>
            <div className="trust-feature-item">
              <Award size={20} className="trust-icon" />
              <div>
                <strong>30-Day Service Guarantee</strong>
                <p>Complete rework or 100% refund policy</p>
              </div>
            </div>
            <div className="trust-feature-item">
              <Calendar size={20} className="trust-icon" />
              <div>
                <strong>Pay Post-Completion</strong>
                <p>Release payment only when satisfied</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 14. FINAL FOOTER */}
      <Footer
        onNavigateSection={(categoryName) => {
          if (categoryName) setActiveCategory(categoryName);
        }}
        onOpenCustomerPortal={() => {
          setSelectedService(null);
          navigate("/login");
        }}
        onOpenProviderPortal={() => {
          setSelectedService(null);
          navigate("/provider/login");
        }}
      />

      {/* 5. Floating Bottom Navigation Bar (Urban Company Inspired) */}
      <FloatingNav
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        activeSubcategory={activeSubcategory}
        setActiveSubcategory={setActiveSubcategory}
      />

      {/* Portal Demonstration Modal if clicked */}
      {portalModal && (
        <div
          className="portal-modal-backdrop"
          onClick={() => {
            setPortalModal(null);
            setSelectedService(null);
          }}
        >
          <div className="portal-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {portalModal === "service" && selectedService
                  ? selectedService.name
                  : portalModal === "customer"
                    ? "Customer Booking Hub"
                    : "Provider Pro Operations Suite"}
              </h3>
              <button
                className="close-modal"
                onClick={() => {
                  setPortalModal(null);
                  setSelectedService(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>
                {portalModal === "service" && selectedService
                  ? selectedService.isSample
                    ? `Sample Preview (${selectedService.category}) — Live tutor matching and booking for ${selectedService.name} in ${selectedLocality} will be available once connected to the backend.`
                    : `Category: ${selectedService.category}${
                        selectedService.startingPrice != null
                          ? ` • Demo starting price ₹${selectedService.startingPrice.toLocaleString("en-IN")}`
                          : ""
                      }. Connect with verified pros in ${selectedService ? selectedLocality : "your area"}.`
                  : portalModal === "customer"
                    ? "Track active AC technician arrival in real-time, view invoice estimates, and chat directly with verified specialists in Najafgarh."
                    : "Manage same-day incoming service bookings, dispatch team schedules, manage KYC documentation, and track instant payout settlements."}
              </p>
              <div className="modal-actions">
                <button
                  className="modal-primary-btn"
                  onClick={() => {
                    setPortalModal(null);
                    setSelectedService(null);
                  }}
                >
                  {portalModal === "service"
                    ? "Continue to Booking"
                    : `Enter ${portalModal === "customer" ? "Customer Portal" : "Provider Hub"}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AuthBootstrapScreen() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#fafafa",
        color: "#111111",
        fontFamily: "Inter, sans-serif",
        fontWeight: 600,
      }}
    >
      Loading your HireHaat session...
    </div>
  );
}

function ProtectedRoute({ allowedRole, loginPath, children }) {
  const { user, isAuthenticated, isBootstrapping } = useAuth();
  if (isBootstrapping) return <AuthBootstrapScreen />;
  if (!isAuthenticated) return <Navigate to={loginPath} replace />;
  if (user?.role !== allowedRole) {
    const fallback =
      user?.role === "admin"
        ? "/admin/dashboard"
        : user?.role === "provider"
          ? "/provider/dashboard"
          : user?.role === "customer"
            ? "/customer/dashboard"
            : "/";
    return <Navigate to={fallback} replace />;
  }
  return children;
}

function getSafeInternalPath(rawPath, fallback = "/customer/dashboard") {
  if (typeof rawPath === "string" && rawPath.startsWith("/") && !rawPath.startsWith("//")) {
    return rawPath;
  }
  return fallback;
}

function PublicAuthRoute({ children }) {
  const location = useLocation();
  const { isAuthenticated, isBootstrapping, isAdmin, isProvider, isCustomer } = useAuth();
  if (isBootstrapping) return <AuthBootstrapScreen />;
  if (isAuthenticated && isAdmin) return <Navigate to="/admin/dashboard" replace />;
  if (isAuthenticated && isProvider) return <Navigate to="/provider/dashboard" replace />;
  if (isAuthenticated && isCustomer) {
    const target = getSafeInternalPath(location.state?.from, "/customer/dashboard");
    return <Navigate to={target} replace />;
  }
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<AuthBootstrapScreen />}>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/login"
        element={
          <PublicAuthRoute>
            <CustomerLogin />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/customer/login"
        element={
          <PublicAuthRoute>
            <CustomerLogin />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicAuthRoute>
            <CustomerRegister />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/customer/dashboard"
        element={
          <ProtectedRoute allowedRole="customer" loginPath="/login">
            <CustomerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/provider/login"
        element={
          <PublicAuthRoute>
            <ProviderLogin />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/provider/register"
        element={
          <PublicAuthRoute>
            <ProviderRegister />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/provider/dashboard"
        element={
          <ProtectedRoute allowedRole="provider" loginPath="/provider/login">
            <ProviderDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/login"
        element={
          <PublicAuthRoute>
            <AdminLogin />
          </PublicAuthRoute>
        }
      />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/curated-providers"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="curated-providers" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/providers"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="providers" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/provider-verifications"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="provider-verifications" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/services"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="services" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/offerings"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="offerings" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/customers"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="customers" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bookings"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="bookings" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/payments"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="payments" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reviews"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="reviews" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/support"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="support" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="reports" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRole="admin" loginPath="/admin/login">
            <AdminDashboard initialSection="settings" />
          </ProtectedRoute>
        }
      />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/contact" element={<ContactUs />} />
      <Route path="/services" element={<AllServices />} />
      <Route path="/services/home-cleaning" element={<HomeCleaning />} />
      <Route path="/services/beauty-wellness" element={<BeautyWellness />} />
      <Route path="/services/repairing-maintenance" element={<RepairingMaintenance />} />
      <Route path="/services/education" element={<Education />} />
      <Route path="/services/:slug" element={<ServiceDetails />} />
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
      <Route path="/refund-policy" element={<RefundPolicy />} />
      <Route path="/help" element={<HelpCenter />} />
      <Route path="/professionals" element={<ProfessionalsDirectory />} />
      <Route path="/professionals/:slug" element={<ProfessionalDetails />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
