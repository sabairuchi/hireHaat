import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  LocateFixed,
  MapPin,
  Navigation,
  X,
} from "lucide-react";
import "./CinematicIntro.css";

const INTRO_SESSION_KEY = "hirehaat_intro_completed";
const SAVED_LOCATION_KEY = "hirehaat_confirmed_location";

function getSavedLocation() {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(SAVED_LOCATION_KEY) || "";
  } catch {
    return "";
  }
}

export default function CinematicIntro({
  localities = [],
  initialLocality = "Najafgarh, New Delhi",
  onConfirmLocation = () => {},
}) {
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== "true";
  });

  // Scenes: "logo" -> "location" -> "reveal" -> unmounted
  const [scene, setScene] = useState("logo");

  // Location sub-states:
  // "prompt" | "detecting" | "detected" | "saved" | "fallback"
  const [locationStatus, setLocationStatus] = useState(() =>
    getSavedLocation() ? "saved" : "prompt"
  );
  const [detectedAddress, setDetectedAddress] = useState(() =>
    getSavedLocation() ? "Previously confirmed service area" : ""
  );
  const [detectedArea, setDetectedArea] = useState(() => getSavedLocation());
  const [errorNote, setErrorNote] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [customInput, setCustomInput] = useState("");

  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const finishIntro = useCallback(
    (confirmedArea) => {
      if (confirmedArea) {
        onConfirmLocation(confirmedArea);
        try {
          window.localStorage.setItem(SAVED_LOCATION_KEY, confirmedArea);
        } catch {
          // Ignore storage quota errors
        }
      }
      try {
        window.sessionStorage.setItem(INTRO_SESSION_KEY, "true");
      } catch {
        // Ignore storage errors
      }

      setScene("reveal");
      setTimeout(() => {
        if (isMounted.current) {
          setIsVisible(false);
        }
      }, 720);
    },
    [onConfirmLocation]
  );

  const runGeolocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("fallback");
      setErrorNote("Geolocation is not supported by your browser. Please choose your area below.");
      setManualOpen(true);
      return;
    }

    setLocationStatus("detecting");
    setErrorNote("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (!isMounted.current) return;
        const { latitude, longitude } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`
          );
          if (!response.ok) throw new Error("Reverse geocode unavailable");
          const data = await response.json();
          const addr = data?.address || {};
          const area =
            addr.suburb ||
            addr.neighbourhood ||
            addr.city_district ||
            addr.town ||
            addr.city ||
            addr.state_district ||
            "Your Current Area";
          const city = addr.city || addr.state || "";
          const formattedArea = city && area !== city ? `${area}, ${city}` : area;
          const fullLine = data?.display_name || formattedArea;

          if (!isMounted.current) return;
          setDetectedArea(formattedArea);
          setDetectedAddress(fullLine);
          setLocationStatus("detected");
        } catch {
          if (!isMounted.current) return;
          const coordLabel = `Lat ${latitude.toFixed(3)}, Lon ${longitude.toFixed(3)}`;
          setDetectedArea(coordLabel);
          setDetectedAddress("GPS coordinates detected — confirm or choose a city below.");
          setLocationStatus("detected");
        }
      },
      (err) => {
        if (!isMounted.current) return;
        setLocationStatus("fallback");
        setManualOpen(true);
        if (err.code === 1) {
          setErrorNote("Location permission was declined. Select your service area manually below.");
        } else if (err.code === 3) {
          setErrorNote("Location request timed out. Please select your service area below.");
        } else {
          setErrorNote("Unable to detect location automatically. Choose your area below.");
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 120000,
      }
    );
  }, []);

  // Scene 1 -> Scene 2 timing (~1.75s logo intro)
  useEffect(() => {
    if (!isVisible || scene !== "logo") return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const logoHoldMs = prefersReduced ? 600 : 1750;
    const timer = setTimeout(() => {
      if (isMounted.current) {
        setScene("location");
      }
    }, logoHoldMs);

    return () => clearTimeout(timer);
  }, [isVisible, scene]);

  // Scene 2 initialization: check pre-granted permission only when no saved location exists
  useEffect(() => {
    if (!isVisible || scene !== "location") return;
    if (getSavedLocation()) return;

    // Only auto-query geolocation if permission was ALREADY granted by the user
    if (navigator?.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((result) => {
          if (!isMounted.current) return;
          if (result.state === "granted") {
            runGeolocation();
          }
        })
        .catch(() => {});
    }
  }, [isVisible, scene, runGeolocation]);

  // Lock body scroll while intro is active
  useEffect(() => {
    if (!isVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isVisible]);

  if (!isVisible) return null;

  const handleManualPick = (locality) => {
    setDetectedArea(locality);
    setDetectedAddress("Selected service locality");
    setLocationStatus("detected");
    setManualOpen(false);
    setErrorNote("");
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    handleManualPick(trimmed);
    setCustomInput("");
  };

  return (
    <div
      className={`cx-intro-overlay scene-${scene}`}
      role="dialog"
      aria-modal="true"
      aria-label="HireHaat Opening Experience"
    >
      {/* Skip Intro Button */}
      <button
        type="button"
        className="intro-skip-btn"
        onClick={() => finishIntro(detectedArea || initialLocality)}
      >
        <span>Skip Intro</span>
        <X size={14} />
      </button>

      {/* ============================================================
          SCENE 1: HIREHAAT LOGO INTRO
          ============================================================ */}
      {scene === "logo" && (
        <div className="intro-scene-logo">
          <div className="intro-logo-halo" aria-hidden="true" />
          <div className="intro-logo-lockup">
            <span className="intro-logo-hire">Hire</span>
            <span className="intro-logo-haat">Haat</span>
          </div>
          <p className="intro-logo-tagline">
            Trusted home &amp; lifestyle professionals
          </p>
        </div>
      )}

      {/* ============================================================
          SCENE 2: LOCATION DETECTION ANIMATION & CONFIRMATION
          ============================================================ */}
      {(scene === "location" || scene === "reveal") && (
        <div className="intro-scene-location">
          {/* Circular Radar / Map Surface */}
          <div className="intro-radar-stage" aria-hidden="true">
            <svg
              className="intro-radar-svg"
              viewBox="0 0 320 320"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Concentric circular map/radar rings */}
              <circle cx="160" cy="160" r="144" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <circle
                cx="160"
                cy="160"
                r="108"
                stroke="rgba(255,255,255,0.11)"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <circle cx="160" cy="160" r="70" stroke="rgba(250,204,21,0.22)" strokeWidth="1" />
              <circle cx="160" cy="160" r="34" stroke="rgba(250,204,21,0.3)" strokeWidth="1" />

              {/* Subtle map sector lines */}
              <path
                d="M160 16 V304 M16 160 H304 M58 58 L262 262 M262 58 L58 262"
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="1"
              />
            </svg>

            {/* Rotating Radar Sweep */}
            <div
              className={`intro-radar-sweep ${
                locationStatus === "detecting" ? "is-scanning" : ""
              }`}
            />

            {/* Expanding Ripples */}
            <span className="intro-ripple r1" />
            <span className="intro-ripple r2" />
            <span className="intro-ripple r3" />

            {/* Dropping Center Location Pin */}
            <div className="intro-pin-drop">
              <div className="intro-pin-badge">
                <MapPin size={26} strokeWidth={2.4} />
              </div>
              <span className="intro-pin-shadow" />
            </div>
          </div>

          {/* Dynamic Status & Location Confirmation Copy */}
          <div className="intro-location-copy">
            {locationStatus === "detecting" && (
              <>
                <h2 className="intro-status-heading">Finding services near you...</h2>
                <p className="intro-status-sub">
                  Checking verified professionals available in your neighbourhood.
                </p>
              </>
            )}

            {locationStatus === "prompt" && (
              <>
                <h2 className="intro-status-heading">Finding services near you...</h2>
                <p className="intro-status-sub">
                  Allow location access or select your area to see local pros &amp; pricing.
                </p>
                <div className="intro-action-group">
                  <button
                    type="button"
                    className="intro-btn-primary"
                    onClick={runGeolocation}
                  >
                    <LocateFixed size={17} />
                    <span>Detect My Location</span>
                  </button>
                  <button
                    type="button"
                    className="intro-btn-secondary"
                    onClick={() => setManualOpen((prev) => !prev)}
                  >
                    <span>Select Area Manually</span>
                    <ChevronDown size={15} />
                  </button>
                </div>
              </>
            )}

            {(locationStatus === "detected" || locationStatus === "saved") && (
              <div className="intro-confirmed-block">
                <span className="intro-delivering-kicker">
                  Delivering service at
                </span>
                <h2 className="intro-detected-area">{detectedArea}</h2>
                {detectedAddress && (
                  <p className="intro-detected-address">{detectedAddress}</p>
                )}

                <div className="intro-action-group">
                  <button
                    type="button"
                    className="intro-btn-primary"
                    onClick={() => finishIntro(detectedArea)}
                  >
                    <Check size={17} />
                    <span>Continue to HireHaat</span>
                    <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    className="intro-btn-secondary"
                    onClick={() => setManualOpen((prev) => !prev)}
                  >
                    <span>Change Location</span>
                  </button>
                </div>
              </div>
            )}

            {locationStatus === "fallback" && (
              <>
                <h2 className="intro-status-heading">Select Your Service Area</h2>
                {errorNote && <p className="intro-error-note">{errorNote}</p>}
                <div className="intro-action-group">
                  <button
                    type="button"
                    className="intro-btn-secondary"
                    onClick={runGeolocation}
                  >
                    <Navigation size={15} />
                    <span>Retry Detection</span>
                  </button>
                </div>
              </>
            )}

            {/* Manual Locality Picker */}
            {(manualOpen || locationStatus === "fallback") && (
              <div className="intro-manual-panel">
                <form className="intro-manual-form" onSubmit={handleCustomSubmit}>
                  <input
                    type="text"
                    placeholder="Enter area or pincode (e.g. Dwarka, New Delhi)"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    className="intro-manual-input"
                  />
                  <button type="submit" className="intro-manual-submit">
                    Set
                  </button>
                </form>

                {localities.length > 0 && (
                  <div className="intro-locality-chips">
                    {localities.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        className={`intro-locality-chip ${
                          detectedArea === loc ? "is-active" : ""
                        }`}
                        onClick={() => handleManualPick(loc)}
                      >
                        <MapPin size={12} />
                        <span>{loc}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
