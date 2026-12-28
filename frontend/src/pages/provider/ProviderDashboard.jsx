import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getCurrentUser } from "../../services/authService";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  PROVIDER_DOCUMENT_TYPES,
  fetchProviderProfile,
  listProviderDocuments,
} from "../../services/providerService";
import ProviderSidebar from "../../components/provider/ProviderSidebar";
import ProviderProfileSection from "../../components/provider/ProviderProfileSection";
import ProviderOfferingsSection from "../../components/provider/ProviderOfferingsSection";
import ProviderDocumentsSection from "../../components/provider/ProviderDocumentsSection";
import ProviderBookingsSection from "../../components/provider/ProviderBookingsSection";
import ProviderSecuritySection from "../../components/provider/ProviderSecuritySection";
import NotificationBell from "../../components/common/NotificationBell";
import "./ProviderDashboard.css";

function computeProfileCompletion(profile, documents) {
  const checks = [
    Boolean(profile?.businessName?.trim()),
    Boolean(profile?.description?.trim()),
    typeof profile?.experienceYears === "number" && profile.experienceYears > 0,
    Array.isArray(profile?.serviceAreas) && profile.serviceAreas.length > 0,
    documents.some((d) => d.documentType === PROVIDER_DOCUMENT_TYPES.IDENTITY_PROOF),
    documents.some((d) => d.documentType === PROVIDER_DOCUMENT_TYPES.ADDRESS_PROOF),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export default function ProviderDashboard() {
  const { user, syncUser, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProviderDashboard() {
      try {
        const [me, providerProfile, docs] = await Promise.all([
          getCurrentUser(),
          fetchProviderProfile(),
          listProviderDocuments(),
        ]);

        if (!active) return;

        if (me) syncUser(me);
        if (providerProfile) setProfile(providerProfile);
        setDocuments(Array.isArray(docs) ? docs : []);
      } catch (error) {
        if (active) {
          setDataError(
            extractApiErrorMessage(error, "Unable to load your provider onboarding details.")
          );
        }
      } finally {
        if (active) {
          setIsLoadingData(false);
        }
      }
    }

    loadProviderDashboard();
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
      navigate("/provider/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const verificationStatus = profile?.verificationStatus || "draft";
  const completionPct = computeProfileCompletion(profile, documents);
  const uploadedCount = documents.length;

  const showProfile = activeTab === "overview" || activeTab === "profile";
  const showDocuments = activeTab === "overview" || activeTab === "documents";
  const showSecurity = activeTab === "overview" || activeTab === "settings";

  return (
    <div className="pdash-shell">
      <ProviderSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
        user={user}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <div className="pdash-main">
        <main className="pdash-content">
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
            <NotificationBell />
          </div>
          {dataError && (
            <div className="pdash-alert error" role="alert">
              <AlertCircle size={16} />
              <span>{dataError}</span>
            </div>
          )}

          {/* Welcome Section */}
          <section className="pdash-welcome" aria-label="Welcome">
            <div>
              <h1>Welcome, {user?.fullName || "Service Partner"}</h1>
              <p>
                Complete your HireHaat partner profile and upload your required verification
                documents to get approved for customer bookings.
              </p>
            </div>

            <span className={`pdash-status-pill ${verificationStatus}`}>
              Verification: {verificationStatus}
            </span>
          </section>

          {/* Metrics: Profile Completion, Verification Progress, Documents */}
          <section className="pdash-metrics-grid" aria-label="Onboarding Progress">
            <div className="pdash-metric-card">
              <span className="pdash-metric-label">Profile Completion</span>
              <div className="pdash-metric-value">{completionPct}%</div>
              <div className="pdash-progress-track">
                <div className="pdash-progress-fill" style={{ width: `${completionPct}%` }} />
              </div>
            </div>

            <div className="pdash-metric-card">
              <span className="pdash-metric-label">Verification Status</span>
              <div>
                <span className={`pdash-status-pill ${verificationStatus}`}>
                  {verificationStatus}
                </span>
              </div>
              <span className="pdash-hint">
                {verificationStatus === "approved"
                  ? "Approved for HireHaat services."
                  : verificationStatus === "pending"
                    ? "Under review by HireHaat."
                    : verificationStatus === "rejected"
                      ? "Update documents and resubmit."
                      : "Complete profile & upload 2 documents."}
              </span>
            </div>

            <div className="pdash-metric-card">
              <span className="pdash-metric-label">Mandatory Documents</span>
              <div className="pdash-metric-value">{uploadedCount} / 2</div>
              <span className="pdash-hint">Identity Proof &amp; Address Proof</span>
            </div>
          </section>

          {showProfile && (
            <>
              <ProviderProfileSection
                user={user}
                profile={profile}
                onProfileUpdated={(updated) => setProfile(updated)}
              />
              <ProviderOfferingsSection />
            </>
          )}

          {showDocuments && (
            <>
              <ProviderDocumentsSection
              verificationStatus={verificationStatus}
              rejectionReason={profile?.rejectionReason}
              documents={documents}
              isLoading={isLoadingData}
              onDocumentsUpdated={(docs) => setDocuments(docs)}
              onStatusUpdated={(nextStatus) =>
                setProfile((prev) =>
                  prev
                    ? { ...prev, verificationStatus: nextStatus, rejectionReason: "" }
                    : prev
                )
              }
            />
            <ProviderBookingsSection />
          </>
          )}

          {showSecurity && <ProviderSecuritySection user={user} profile={profile} />}
        </main>
      </div>
    </div>
  );
}
