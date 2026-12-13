import { useEffect, useRef, useState } from "react";
import { Calendar, GraduationCap, Search, Sparkles, Wrench } from "lucide-react";
import partnerMalePro from "../../assets/partner-male-pro.jpg";
import partnerFemalePro from "../../assets/partner-female-pro.jpg";
import discoverBeautyWellness from "../../assets/discover-beauty-wellness.jpg";
import "./HowHireHaatWorks.css";

const STEPS = [
  {
    number: "01",
    title: "Explore Services",
    description:
      "Browse different service categories and discover the service you need.",
    threshold: 0.05,
  },
  {
    number: "02",
    title: "Choose a Professional",
    description:
      "Explore available service providers and their profiles to find a suitable professional.",
    threshold: 0.34,
  },
  {
    number: "03",
    title: "Book Your Service",
    description: "Choose your preferred service and submit a booking request.",
    threshold: 0.64,
  },
  {
    number: "04",
    title: "Get Your Service Done",
    description:
      "Connect with your selected provider and manage your service experience.",
    threshold: 0.9,
  },
];

function getInitialReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

export default function HowHireHaatWorks() {
  const sectionRef = useRef(null);
  const [hasEntered, setHasEntered] = useState(getInitialReducedMotion);
  const [scrollProgress, setScrollProgress] = useState(() =>
    getInitialReducedMotion() ? 1 : 0
  );
  const [stepOneCount, setStepOneCount] = useState(() =>
    getInitialReducedMotion() ? 1 : 0
  );

  // Detect section entry
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Synchronize connecting yellow line & step reveal with scroll progression
  useEffect(() => {
    if (!hasEntered || getInitialReducedMotion()) return;

    let rafId = null;

    const updateProgress = () => {
      const el = sectionRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const start = viewportH * 0.85;
      const end = viewportH * 0.28;
      const raw = (start - rect.top) / (start - end);
      const clamped = Math.max(0.22, Math.min(1, raw));

      setScrollProgress((prev) => (clamped > prev ? clamped : prev));
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        updateProgress();
        rafId = null;
      });
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [hasEntered]);

  // Animate step 01 counter from 00 -> 01
  useEffect(() => {
    if (!hasEntered || stepOneCount === 1) return;
    const timer = window.setTimeout(() => setStepOneCount(1), 220);
    return () => window.clearTimeout(timer);
  }, [hasEntered, stepOneCount]);

  return (
    <section
      ref={sectionRef}
      className="hhw-section"
      aria-label="How HireHaat Works"
    >
      <div className={`hhw-inner ${hasEntered ? "is-entered" : ""}`}>
        <header className="hhw-header">
          <h2 className="hhw-heading">How HireHaat Works</h2>
          <p className="hhw-subtitle">
            Getting the help you need is simple. Find the right service professional in
            just a few steps.
          </p>
        </header>

        <div className="hhw-timeline-wrap">
          <div className="hhw-track-desktop" aria-hidden="true">
            <div
              className="hhw-track-desktop-fill"
              style={{ width: `${Math.round(scrollProgress * 100)}%` }}
            />
          </div>

          <div className="hhw-track-mobile" aria-hidden="true">
            <div
              className="hhw-track-mobile-fill"
              style={{ height: `${Math.round(scrollProgress * 100)}%` }}
            />
          </div>

          <div className="hhw-grid">
            {STEPS.map((step, index) => {
              const isActive = hasEntered && scrollProgress >= step.threshold;
              const displayNumber =
                index === 0 ? `0${stepOneCount}` : step.number;

              return (
                <article
                  key={step.number}
                  className={`hhw-step ${isActive ? "is-active" : ""}`}
                >
                  <div className="hhw-step-head">
                    <span className="hhw-num-badge">{displayNumber}</span>
                  </div>

                  <div className="hhw-stage" aria-hidden="true">
                    {index === 0 && (
                      <div className="hhw-explore-stage">
                        <span className="hhw-search-core">
                          <Search size={18} strokeWidth={2.2} />
                        </span>
                        <div className="hhw-mini-cats">
                          <span className="hhw-mini-cat">
                            <Wrench size={14} />
                          </span>
                          <span className="hhw-mini-cat">
                            <Sparkles size={14} />
                          </span>
                          <span className="hhw-mini-cat">
                            <GraduationCap size={14} />
                          </span>
                        </div>
                      </div>
                    )}

                    {index === 1 && (
                      <div className="hhw-pros-stage">
                        <span className="hhw-pro-avatar">
                          <img src={partnerFemalePro} alt="" />
                        </span>
                        <span className="hhw-pro-avatar">
                          <img src={partnerMalePro} alt="" />
                        </span>
                        <span className="hhw-pro-avatar">
                          <img src={discoverBeautyWellness} alt="" />
                        </span>
                      </div>
                    )}

                    {index === 2 && (
                      <div className="hhw-book-stage">
                        <div className="hhw-cal-row">
                          <span className="hhw-cal-day">14</span>
                          <span className="hhw-cal-day is-picked">15</span>
                          <span className="hhw-cal-day">16</span>
                          <span className="hhw-cal-day">17</span>
                        </div>
                        <span className="hhw-confirm-pill">
                          <Calendar size={11} />
                          <span>Request Sent</span>
                        </span>
                      </div>
                    )}

                    {index === 3 && (
                      <div className="hhw-done-stage">
                        <span className="hhw-done-ring" />
                        <span className="hhw-done-circle">
                          <svg width="22" height="22" viewBox="0 0 24 24">
                            <path
                              className="hhw-check-path"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </span>
                      </div>
                    )}
                  </div>

                  <h3 className="hhw-step-title">{step.title}</h3>
                  <p className="hhw-step-desc">{step.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
