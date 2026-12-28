import { Suspense, lazy, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarCheck2,
  CreditCard,
  FileCheck2,
  Home,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  Star,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import apiClient, { extractApiErrorMessage } from "../../services/apiClient";
import CuratedProvidersManager from "../../components/admin/CuratedProvidersManager";
import ProviderVerificationsManager from "../../components/admin/ProviderVerificationsManager";
import ServicesCatalogueManager from "../../components/admin/ServicesCatalogueManager";
import OfferingsModerationManager from "../../components/admin/OfferingsModerationManager";
import CustomersManager from "../../components/admin/CustomersManager";
import ProvidersManager from "../../components/admin/ProvidersManager";
import BookingsManager from "../../components/admin/BookingsManager";
import PaymentsManager from "../../components/admin/PaymentsManager";
import ReviewsManager from "../../components/admin/ReviewsManager";
import SupportEnquiriesManager from "../../components/admin/SupportEnquiriesManager";
const ReportsAnalyticsManager = lazy(() => import("../../components/admin/ReportsAnalyticsManager"));
import AdminSettingsManager from "../../components/admin/AdminSettingsManager";
import NotificationBell from "../../components/common/NotificationBell";
import "../customer/CustomerAuth.css";
import "../provider/ProviderDashboard.css";
import "./AdminDashboard.css";

export default function AdminDashboard({ initialSection = "overview" }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const activeSection =
    location.pathname === "/admin/providers"
      ? "providers"
      : location.pathname === "/admin/curated-providers"
      ? "curated-providers"
      : location.pathname === "/admin/provider-verifications"
        ? "provider-verifications"
        : location.pathname === "/admin/services"
          ? "services"
          : location.pathname === "/admin/offerings"
            ? "offerings"
          : location.pathname === "/admin/customers"
            ? "customers"
            : location.pathname === "/admin/bookings"
              ? "bookings"
              : location.pathname === "/admin/payments"
                ? "payments"
              : location.pathname === "/admin/reviews"
                ? "reviews"
                : location.pathname === "/admin/support"
                  ? "support"
                  : location.pathname === "/admin/reports"
                    ? "reports"
                    : location.pathname === "/admin/settings"
                      ? "settings"
                      : initialSection;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [stats, setStats] = useState({ usersCount: null, verificationsCount: null });
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (activeSection !== "overview") return;
    let active = true;

    async function loadAdminSummary() {
      try {
        const [usersRes, verificationsRes] = await Promise.all([
          apiClient.get("/admin/users"),
          apiClient.get("/admin/providers/verifications"),
        ]);
        if (!active) return;
        const usersList = usersRes.data?.data;
        const verificationsList = verificationsRes.data?.data;
        setStats({
          usersCount: Array.isArray(usersList) ? usersList.length : 0,
          verificationsCount: Array.isArray(verificationsList)
            ? verificationsList.length
            : 0,
        });
      } catch (error) {
        if (active) {
          setLoadError(
            extractApiErrorMessage(error, "Unable to fetch admin marketplace metrics.")
          );
        }
      }
    }

    loadAdminSummary();
    return () => {
      active = false;
    };
  }, [activeSection]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/admin/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="adash-shell">
      <div
        className={`adash-backdrop ${mobileMenuOpen ? "open" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`adash-sidebar ${mobileMenuOpen ? "open" : ""}`}>
        <div>
          <Link to="/" className="adash-brand">
            <span className="adash-brand-badge">HH</span>
            <span>
              <strong style={{ display: "block", fontSize: 16 }}>HireHaat</strong>
              <span style={{ fontSize: 11, color: "#FACC15", fontWeight: 600 }}>
                Admin Console
              </span>
            </span>
          </Link>

          <nav className="adash-nav" aria-label="Admin Navigation">
            <Link
              to="/admin/dashboard"
              className={`adash-nav-item ${activeSection === "overview" ? "active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <LayoutDashboard size={17} />
              <span>Overview</span>
            </Link>

            <div className="adash-nav-group-label">Provider Management</div>

            <Link
              to="/admin/providers"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "providers" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Users size={17} />
              <span>Provider Management</span>
            </Link>

            <Link
              to="/admin/provider-verifications"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "provider-verifications" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <FileCheck2 size={17} />
              <span>Provider Verifications</span>
            </Link>

            <Link
              to="/admin/curated-providers"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "curated-providers" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Users size={17} />
              <span>Curated Providers</span>
            </Link>

            <div className="adash-nav-group-label">Catalogue</div>

            <Link
              to="/admin/services"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "services" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Layers size={17} />
              <span>Manage Services</span>
            </Link>

            <Link
              to="/admin/offerings"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "offerings" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <FileCheck2 size={17} />
              <span>Service Offerings</span>
            </Link>

            <div className="adash-nav-group-label">Users</div>

            <Link
              to="/admin/customers"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "customers" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <UserCog size={17} />
              <span>Customer Management</span>
            </Link>

            <div className="adash-nav-group-label">Operations</div>

            <Link
              to="/admin/bookings"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "bookings" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <CalendarCheck2 size={17} />
              <span>Booking Management</span>
            </Link>

            <Link
              to="/admin/payments"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "payments" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <CreditCard size={17} />
              <span>Payments & Refunds</span>
            </Link>

            <Link
              to="/admin/reviews"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "reviews" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Star size={17} />
              <span>Reviews &amp; Ratings</span>
            </Link>

            <Link
              to="/admin/support"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "support" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <LifeBuoy size={17} />
              <span>Support &amp; Enquiries</span>
            </Link>

            <div className="adash-nav-group-label">Insights &amp; System</div>

            <Link
              to="/admin/reports"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "reports" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <BarChart3 size={17} />
              <span>Reports &amp; Analytics</span>
            </Link>

            <Link
              to="/admin/settings"
              className={`adash-nav-item adash-nav-sub ${
                activeSection === "settings" ? "active" : ""
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Settings size={17} />
              <span>Admin Settings</span>
            </Link>

            <Link to="/" className="adash-nav-item">
              <Home size={17} />
              <span>Back to Homepage</span>
            </Link>
          </nav>
        </div>

        <div className="adash-sidebar-footer">
          <div style={{ padding: "8px 12px", fontSize: 12, color: "rgba(255,255,255,0.7)" }}>
            <strong style={{ display: "block", color: "#fff" }}>
              {user?.fullName || "Administrator"}
            </strong>
            <span>{user?.email || ""}</span>
          </div>

          <button
            type="button"
            className="adash-nav-item adash-nav-logout"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={17} />
            <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      <div className="adash-main">
        <header className="adash-mobile-bar">
          <span style={{ fontWeight: 800 }}>HireHaat Admin</span>
          <button
            type="button"
            className="adash-btn-secondary"
            style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,0.2)" }}
            onClick={() => setMobileMenuOpen((p) => !p)}
            aria-label="Toggle admin menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </header>

        <main className="adash-content">
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
            <NotificationBell />
          </div>
          {activeSection === "curated-providers" ? (
            <CuratedProvidersManager />
          ) : activeSection === "provider-verifications" ? (
            <ProviderVerificationsManager />
          ) : activeSection === "services" ? (
            <ServicesCatalogueManager />
          ) : activeSection === "offerings" ? (
            <OfferingsModerationManager />
          ) : activeSection === "customers" ? (
            <CustomersManager />
          ) : activeSection === "providers" ? (
            <ProvidersManager />
          ) : activeSection === "bookings" ? (
            <BookingsManager />
          ) : activeSection === "payments" ? (
            <PaymentsManager />
          ) : activeSection === "reviews" ? (
            <ReviewsManager />
          ) : activeSection === "support" ? (
            <SupportEnquiriesManager />
          ) : activeSection === "reports" ? (
            <Suspense fallback={<div style={{ padding: 24, color: "#71717a" }}>Loading analytics...</div>}>
              <ReportsAnalyticsManager />
            </Suspense>
          ) : activeSection === "settings" ? (
            <AdminSettingsManager />
          ) : (
            <section className="cd-card" aria-label="Admin Overview">
              <span className="cd-badge">Admin Session Active • Marketplace Console</span>
              <h1 className="cd-heading">Welcome, {user?.fullName || "Administrator"}</h1>
              <p className="cd-sub">
                Your HireHaat admin session is authenticated and verified via role-based
                authorization.
              </p>

              {loadError && (
                <div className="auth-banner auth-banner-warn" style={{ marginTop: 16 }} role="status">
                  <span>{loadError}</span>
                </div>
              )}

              <div className="cd-details-grid">
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Admin Email</span>
                  <span className="cd-detail-value">{user?.email || "—"}</span>
                </div>
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Account Role</span>
                  <span className="cd-detail-value" style={{ textTransform: "capitalize" }}>
                    {user?.role || "admin"}
                  </span>
                </div>
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Total Marketplace Users</span>
                  <span className="cd-detail-value">
                    {stats.usersCount === null ? "Loading..." : stats.usersCount}
                  </span>
                </div>
                <div className="cd-detail-item">
                  <span className="cd-detail-label">Verification Requests</span>
                  <span className="cd-detail-value">
                    {stats.verificationsCount === null
                      ? "Loading..."
                      : stats.verificationsCount}
                  </span>
                </div>
              </div>

              <div className="cd-actions" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link
                  to="/admin/provider-verifications"
                  className="adash-btn-yellow"
                  style={{ textDecoration: "none" }}
                >
                  Review Provider Verifications
                </Link>
                <Link
                  to="/admin/curated-providers"
                  className="adash-btn-secondary"
                  style={{ textDecoration: "none" }}
                >
                  Manage Curated Providers
                </Link>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
