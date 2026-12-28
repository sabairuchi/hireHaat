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
import {
  getCurrentUser,
  resendVerificationEmail,
  verifyEmailCode,
} from "../../services/authService";
import { extractApiErrorMessage } from "../../services/apiClient";
import { fetchCustomerAddresses, fetchCustomerProfile } from "../../services/customerService";
import DashboardSidebar from "../../components/customer/DashboardSidebar";
import ProfileSection from "../../components/customer/ProfileSection";
import AddressesSection from "../../components/customer/AddressesSection";
import CustomerBookingsSection from "../../components/customer/CustomerBookingsSection";
import SecuritySection from "../../components/customer/SecuritySection";
import NotificationBell from "../../components/common/NotificationBell";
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
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState({ type: "", text: "" });

  const handleSendDashboardCode = async () => {
    if (!user?.email || verifyBusy) return;
    setVerifyBusy(true);
    setVerifyFeedback({ type: "", text: "" });
    setVerifyOpen(true);
    try {
      const res = await resendVerificationEmail(user.email);
      setVerifyFeedback({
        type: "success",
        text: res?.message || `A 6-digit verification code has been sent to ${user.email}.`,
      });
    } catch (error) {
      setVerifyFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to send verification code."),
      });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleVerifyDashboardCode = async (e) => {
    e.preventDefault();
    if (!user?.email || verifyBusy) return;
    if (!/^\d{6}$/.test(verifyCode.trim())) {
      setVerifyFeedback({ type: "error", text: "Please enter the 6-digit verification code." });
      return;
    }
    setVerifyBusy(true);
    setVerifyFeedback({ type: "", text: "" });
    try {
      const res = await verifyEmailCode({ email: user.email, code: verifyCode.trim() });
      syncUser({ ...user, isEmailVerified: true });
      setVerifyOpen(false);
      setVerifyCode("");
      setVerifyFeedback({ type: "success", text: res?.message || "Email verified successfully!" });
    } catch (error) {
      setVerifyFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Invalid or expired verification code."),
      });
    } finally {
      setVerifyBusy(false);
    }
  };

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
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <NotificationBell />
              <Link to="/" className="custdash-browse-btn">
                <span>Browse Services</span>
                <ArrowRight size={17} />
              </Link>
            </div>
          </section>

          {/* Email Verification Banner for unverified customers */}
          {user && !user.isEmailVerified && (
            <section
              style={{
                background: "#fefce8",
                border: "1px solid #facc15",
                borderRadius: 14,
                padding: "14px 18px",
                marginBottom: 18,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
              aria-label="Email Verification"
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#111111", fontSize: 13.5 }}>
                  <AlertCircle size={18} color="#ca8a04" />
                  <span>
                    Your email (<strong>{user.email}</strong>) is not verified yet. Verify with a 6-digit code.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSendDashboardCode}
                  disabled={verifyBusy}
                  style={{
                    background: "#facc15",
                    color: "#111111",
                    border: "none",
                    borderRadius: 10,
                    padding: "8px 14px",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  {verifyBusy && !verifyOpen
                    ? "Sending..."
                    : verifyOpen
                    ? "Resend Code"
                    : "Verify Email"}
                </button>
              </div>

              {verifyOpen && (
                <form
                  onSubmit={handleVerifyDashboardCode}
                  style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit code"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    style={{
                      width: 150,
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1.5px solid #d4d4d8",
                      fontSize: 15,
                      fontWeight: 800,
                      letterSpacing: 4,
                      textAlign: "center",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={verifyBusy}
                    style={{
                      background: "#111111",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 8,
                      padding: "9px 16px",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    {verifyBusy ? "Verifying..." : "Confirm Code"}
                  </button>
                </form>
              )}

              {verifyFeedback.text && (
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: verifyFeedback.type === "error" ? "#991b1b" : "#166534",
                  }}
                  role="status"
                >
                  {verifyFeedback.text}
                </div>
              )}
            </section>
          )}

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
