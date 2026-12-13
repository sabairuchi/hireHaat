import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Mail,
  Phone,
  Shield,
  User,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getCurrentUser } from "../../services/authService";
import { extractApiErrorMessage } from "../../services/apiClient";
import { fetchCustomerAddresses, fetchCustomerProfile } from "../../services/customerService";
import DashboardSidebar from "../../components/customer/DashboardSidebar";
import ProfileSection from "../../components/customer/ProfileSection";
import AddressesSection from "../../components/customer/AddressesSection";
import CustomerBookingsSection from "../../components/customer/CustomerBookingsSection";
import SecuritySection from "../../components/customer/SecuritySection";
import "./CustomerDashboard.css";

export default function CustomerDashboard() {
  const { user, syncUser, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [createdAt, setCreatedAt] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchDashboardData() {
      try {
        const [me, profile, savedAddresses] = await Promise.all([
          getCurrentUser(),
          fetchCustomerProfile(),
          fetchCustomerAddresses(),
        ]);

        if (!active) return;

        // Merge /api/auth/me and /api/customer/profile so phone & accountStatus stay populated after reload
        if (me || profile) {
          syncUser({ ...(me || {}), ...(profile || {}) });
        }
        if (profile?.createdAt) {
          setCreatedAt(profile.createdAt);
        }
        setAddresses(Array.isArray(savedAddresses) ? savedAddresses : []);
      } catch (error) {
        if (active) {
          setDataError(
            extractApiErrorMessage(error, "Unable to load your customer account details.")
          );
        }
      } finally {
        if (active) {
          setIsLoadingData(false);
        }
      }
    }

    fetchDashboardData();
    return () => {
      active = false;
    };
  }, [syncUser]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const hasVerificationFlag = typeof user?.isEmailVerified === "boolean";
  const showProfileSection = activeTab === "dashboard" || activeTab === "profile";
  const showAddressSection = activeTab === "dashboard" || activeTab === "addresses";
  const showSecuritySection = activeTab === "dashboard" || activeTab === "settings";

  return (
    <div className="custdash-shell">
      <DashboardSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
        user={user}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <div className="custdash-main">
        <main className="custdash-content">
          {dataError && (
            <div className="custdash-alert error" role="alert">
              <AlertCircle size={16} />
              <span>{dataError}</span>
            </div>
          )}

          {/* Welcome Banner + Prominent Browse Services CTA */}
          <section className="custdash-welcome" aria-label="Welcome">
            <div>
              <span className="custdash-welcome-badge">
                <Shield size={13} />
                <span>Verified Customer Session</span>
              </span>
              <h1>Welcome back, {user?.fullName || "Customer"}</h1>
              <p>
                Manage your HireHaat profile, saved service addresses, and account security from
                one place.
              </p>
            </div>
            <Link to="/" className="custdash-browse-btn">
              <span>Browse Services</span>
              <ArrowRight size={17} />
            </Link>
          </section>

          {/* Account Overview */}
          <section className="custdash-overview-grid" aria-label="Account Overview">
            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Email Address</span>
                <span className="custdash-stat-icon">
                  <Mail size={15} />
                </span>
              </div>
              <div className="custdash-stat-value">{user?.email || "—"}</div>
            </div>

            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Phone Number</span>
                <span className="custdash-stat-icon">
                  <Phone size={15} />
                </span>
              </div>
              <div className="custdash-stat-value">{user?.phone || "—"}</div>
            </div>

            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Account Role</span>
                <span className="custdash-stat-icon">
                  <User size={15} />
                </span>
              </div>
              <div className="custdash-stat-value" style={{ textTransform: "capitalize" }}>
                {user?.role || "customer"}
              </div>
            </div>

            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Email Verification</span>
                <span className="custdash-stat-icon">
                  <Shield size={15} />
                </span>
              </div>
              <span
                className={`custdash-pill ${
                  hasVerificationFlag && user.isEmailVerified ? "verified" : "unverified"
                }`}
              >
                {hasVerificationFlag && user.isEmailVerified ? (
                  <>
                    <CheckCircle2 size={13} />
                    <span>Verified</span>
                  </>
                ) : (
                  <>
                    <AlertCircle size={13} />
                    <span>{hasVerificationFlag ? "Not Verified" : "Unavailable after reload"}</span>
                  </>
                )}
              </span>
            </div>
          </section>

          {showProfileSection && (
            <ProfileSection user={user} createdAt={createdAt} onProfileUpdated={syncUser} />
          )}

          {showAddressSection && (
            <>
              <AddressesSection
                addresses={addresses}
                isLoading={isLoadingData}
                onAddressesChange={setAddresses}
                onActivateSection={() => setActiveTab("addresses")}
              />
              <CustomerBookingsSection />
            </>
          )}

          {showSecuritySection && <SecuritySection user={user} />}
        </main>
      </div>
    </div>
  );
}
