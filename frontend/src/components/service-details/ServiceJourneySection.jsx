import { useEffect, useRef, useState } from "react";
import { CalendarCheck, CheckCircle2, Search, UserCheck } from "lucide-react";

const JOURNEY_STEPS = [
  {
    number: "01",
    title: "Explore the Service",
    description:
      "Review the service category, options, and overview on HireHaat.",
    icon: Search,
    threshold: 0.08,
  },
  {
    number: "02",
    title: "Choose a Professional",
    description:
      "Browse verified service partners once live provider matching is enabled.",
    icon: UserCheck,
    threshold: 0.35,
  },
  {
    number: "03",
    title: "Arrange Your Service",
    description:
      "Select a convenient time and service address for your household.",
    icon: CalendarCheck,
    threshold: 0.65,
  },
  {
    number: "04",
    title: "Get the Service Completed",
    description:
      "Connect with your verified partner to complete the work smoothly.",
    icon: CheckCircle2,
    threshold: 0.9,
  },
];

function getInitialReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

export default function ServiceJourneySection() {
  const sectionRef = useRef(null);
  const [hasEntered, setHasEntered] = useState(getInitialReducedMotion);
  const [progress, setProgress] = useState(() =>
    getInitialReducedMotion() ? 1 : 0
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasEntered || getInitialReducedMotion()) return;
    let rafId = null;

    const updateProgress = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const raw = (vh * 0.85 - rect.top) / (vh * 0.56);
      const clamped = Math.max(0.24, Math.min(1, raw));
      setProgress((prev) => (clamped > prev ? clamped : prev));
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

  return (
    <section
      ref={sectionRef}
      className="sd-journey-section"
      aria-label="How It Works"
    >
      <div className="sd-wrap">
        <div className="sd-center-head">
          <span className="sd-kicker">Intended Customer Journey</span>
          <h2 className="sd-section-heading">How It Works</h2>
          <p className="sd-center-sub">
            An illustrative overview of how HireHaat connects households with verified
            service professionals.
          </p>
        </div>

        <div className="sd-journey-wrap">
          <div className="sd-journey-line-desktop" aria-hidden="true">
            <div
              className="sd-journey-line-desktop-fill"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>

          <div className="sd-journey-line-mobile" aria-hidden="true">
            <div
              className="sd-journey-line-mobile-fill"
              style={{ height: `${Math.round(progress * 100)}%` }}
            />
          </div>

          <div className="sd-journey-grid">
            {JOURNEY_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = hasEntered && progress >= step.threshold;
              return (
                <article
                  key={step.number}
                  className={`sd-journey-card ${index % 2 === 1 ? "is-alt" : ""} ${
                    isActive ? "is-active" : ""
                  }`}
                >
                  <div className="sd-journey-top">
                    <span className="sd-journey-num">{step.number}</span>
                    <span className="sd-journey-icon" aria-hidden="true">
                      <Icon size={17} />
                    </span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              );
            })}
          </div>
        </div>

        <p className="sd-journey-note">
          Illustrative journey — online booking and live provider selection will be
          enabled in upcoming backend milestones.
        </p>
      </div>
    </section>
  );
}
