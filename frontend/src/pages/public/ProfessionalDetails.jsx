import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Briefcase, MapPin } from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  fetchPublicCuratedProviderBySlug,
  resolveCuratedImageUrl,
} from "../../services/curatedProviderService";
import "./Professionals.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

export default function ProfessionalDetails() {
  const { slug } = useParams();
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

  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [slug]);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const data = await fetchPublicCuratedProviderBySlug(slug);
        if (active) {
          setProvider(data || null);
        }
      } catch (error) {
        if (active) {
          setProvider(null);
          setErrorMsg(
            extractApiErrorMessage(error, "Professional profile not found.")
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [slug]);

  const imgUrl = resolveCuratedImageUrl(provider?.profileImage);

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

      <main className="pro-detail-section">
        <div className="pro-wrap" style={{ marginBottom: 20 }}>
          <Link
            to="/professionals"
            className="auth-back-home"
            style={{ width: "fit-content" }}
          >
            <ArrowLeft size={16} />
            <span>Back to Professionals</span>
          </Link>
        </div>

        {loading ? (
          <div className="pro-wrap">
            <div className="pro-state-box">Loading professional profile...</div>
          </div>
        ) : !provider ? (
          <div className="pro-wrap">
            <div className="pro-state-box" role="alert">
              <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 800 }}>
                Profile unavailable
              </h1>
              <p style={{ margin: "0 0 18px", color: "#52525B" }}>
                {errorMsg || "This professional profile could not be found."}
              </p>
              <Link to="/professionals" className="pro-cat-pill active">
                Browse Professionals
              </Link>
            </div>
          </div>
        ) : (
          <article className="pro-detail-card">
            <div className="pro-detail-media">
              {imgUrl ? (
                <img src={imgUrl} alt={provider.fullName} />
              ) : (
                <span className="pro-initials-fallback" style={{ fontSize: 56 }}>
                  {provider.fullName?.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div className="pro-detail-body">
              <span className="pro-cat-tag">{provider.category}</span>
              <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800 }}>
                {provider.fullName}
              </h1>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#52525B" }}>
                {provider.profession}
              </p>

              {(provider.experience !== null && provider.experience !== undefined) ||
              provider.location ? (
                <div className="pro-card-meta">
                  {provider.experience !== null &&
                    provider.experience !== undefined && (
                      <span>
                        <Briefcase size={14} />
                        <span>{provider.experience} years of experience</span>
                      </span>
                    )}
                  {provider.location && (
                    <span>
                      <MapPin size={14} />
                      <span>{provider.location}</span>
                    </span>
                  )}
                </div>
              ) : null}

              {provider.services?.length > 0 && (
                <div>
                  <strong style={{ display: "block", fontSize: 12.5, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em", color: "#52525B" }}>
                    Services
                  </strong>
                  <div className="pro-services-pills">
                    {provider.services.map((svc) => (
                      <span key={svc} className="pro-svc-chip">
                        {svc}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(provider.about || provider.shortDescription) && (
                <div style={{ marginTop: 6 }}>
                  <strong style={{ display: "block", fontSize: 12.5, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em", color: "#52525B" }}>
                    About
                  </strong>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: "#27272A", whiteSpace: "pre-line" }}>
                    {provider.about || provider.shortDescription}
                  </p>
                </div>
              )}
            </div>
          </article>
        )}
      </main>

      <Footer
        onNavigateSection={() => navigate("/")}
        onOpenCustomerPortal={() => navigate("/login")}
        onOpenProviderPortal={() => navigate("/provider/login")}
      />
    </div>
  );
}
