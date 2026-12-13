import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import HowHireHaatWorks from "../../components/about/HowHireHaatWorks";
import partnerMalePro from "../../assets/partner-male-pro.jpg";
import partnerFemalePro from "../../assets/partner-female-pro.jpg";
import discoverHomeCleaning from "../../assets/discover-home-cleaning.jpg";
import discoverBeautyWellness from "../../assets/discover-beauty-wellness.jpg";
import electricianConsultation from "../../assets/electrician-consultation-card.jpg";
import "./AboutUs.css";

const TEAM_LINEUP = [
  {
    src: electricianConsultation,
    alt: "Indian electrician and maintenance specialist",
    role: "Electrical & Repairs",
  },
  {
    src: partnerFemalePro,
    alt: "Indian female home and wellness professional in black HireHaat uniform",
    role: "Home & Wellness",
  },
  {
    src: partnerMalePro,
    alt: "Indian male technician wearing yellow HireHaat uniform",
    role: "Appliance Technician",
  },
  {
    src: discoverBeautyWellness,
    alt: "Indian female beauty and salon specialist",
    role: "Beauty & Salon",
  },
  {
    src: discoverHomeCleaning,
    alt: "Indian home deep-cleaning professional",
    role: "Home Cleaning",
  },
];

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

function useRevealOnScroll() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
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
      { threshold: 0.16 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, visible];
}

export default function AboutUs() {
  const navigate = useNavigate();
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

  const [missionRef, missionVisible] = useRevealOnScroll();
  const [pillarsRef, pillarsVisible] = useRevealOnScroll();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  return (
    <div className="about-page">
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
        {/* 1. Spacious White Editorial Hero */}
        <section className="about-hero" aria-label="About HireHaat">
          <div className="about-hero-inner">
            <h1 className="about-hero-heading">
              We&apos;re making a difference
              <br />
              to everyday services
            </h1>
            <p className="about-hero-subtitle">
              Creating a trusted way to connect skilled professionals ready to work,
              with Indian households that need quality work done.
            </p>
            <Link to="/provider/register" className="about-hero-cta">
              Partner with us
            </Link>

            <div className="about-media-wrap">
              <div className="about-dot-grid" aria-hidden="true" />
              <div className="about-group-frame">
                <div className="about-group-grid">
                  {TEAM_LINEUP.map((member) => (
                    <div key={member.role} className="about-group-tile">
                      <img src={member.src} alt={member.alt} />
                      <span className="about-group-role">{member.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Warm Off-White Our Mission Section */}
        <section className="about-mission" aria-label="Our Mission">
          <div
            ref={missionRef}
            className={`about-mission-inner ${missionVisible ? "is-visible" : ""}`}
          >
            <div>
              <h2 className="about-mission-heading">Our mission</h2>
              <div className="about-mission-accent" aria-hidden="true" />
            </div>

            <div className="about-mission-copy">
              <p>
                At HireHaat, we&apos;re building a dependable local services marketplace
                rooted in trust, skill, and fair opportunity. We believe in empowering
                verified technicians, home cleaners, beauty specialists, and personal
                tutors with direct access to customers who value reliable craftsmanship.
              </p>
              <p>
                From transparent upfront pricing for families to verified partner
                onboarding and digital growth tools for independent professionals, our
                goal is simple: elevate everyday home services across India while
                helping skilled professionals build lasting businesses.
              </p>
            </div>
          </div>
        </section>

        {/* 3. How HireHaat Works Section */}
        <HowHireHaatWorks />

        {/* 4. Balanced White Brand Pillars */}
        <section className="about-pillars" aria-label="What We Stand For">
          <div
            ref={pillarsRef}
            className={`about-pillars-inner ${pillarsVisible ? "is-visible" : ""}`}
          >
            <article className="about-pillar-card">
              <span className="about-pillar-num">01</span>
              <h3>Verified Professionals</h3>
              <p>
                Every service partner completes document verification before serving
                customers on HireHaat.
              </p>
            </article>

            <article className="about-pillar-card">
              <span className="about-pillar-num">02</span>
              <h3>Upfront Transparency</h3>
              <p>
                Clear service expectations and honest pricing so households book with
                complete confidence.
              </p>
            </article>

            <article className="about-pillar-card">
              <span className="about-pillar-num">03</span>
              <h3>Built for Growth</h3>
              <p>
                Tools that help independent Indian tradespeople reach local demand and
                grow steady income.
              </p>
            </article>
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
