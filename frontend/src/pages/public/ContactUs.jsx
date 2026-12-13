import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, ArrowRight, MessageCircle, MessageSquare, Sparkles } from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import ContactFormSection from "../../components/contact/ContactFormSection";
import HelpOptionsSection from "../../components/contact/HelpOptionsSection";
import ContactFaqSection from "../../components/contact/ContactFaqSection";
import "./ContactUs.css";

const HERO_WORDS = [
  { text: "Have", accent: false },
  { text: "a", accent: false },
  { text: "Question?", accent: false },
  { text: "Let's", accent: true },
  { text: "Make", accent: true },
  { text: "It", accent: false },
  { text: "Happen!", accent: true },
];

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

function useSectionReveal() {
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
      { threshold: 0.14 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, visible];
}

export default function ContactUs() {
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

  const [enquiryType, setEnquiryType] = useState("Customer Support");
  const [parallaxOffset, setParallaxOffset] = useState({ x: 0, y: 0 });

  const [formRef, formVisible] = useSectionReveal();
  const [helpRef, helpVisible] = useSectionReveal();
  const [faqRef, faqVisible] = useSectionReveal();
  const [ctaRef, ctaVisible] = useSectionReveal();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const scrollToForm = useCallback(() => {
    document
      .getElementById("contact-form-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleSelectHelpOption = useCallback(
    (type) => {
      setEnquiryType(type);
      scrollToForm();
    },
    [scrollToForm]
  );

  const handleHeroMouseMove = useCallback((e) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 14;
    setParallaxOffset({ x, y });
  }, []);

  return (
    <div className="cu-page">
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
        {/* SECTION 1 — HERO: LET'S TALK! */}
        <section
          className="cu-hero"
          aria-label="Contact HireHaat"
          onMouseMove={handleHeroMouseMove}
        >
          <div
            className="cu-hero-decor"
            aria-hidden="true"
            style={{
              transform: `translate3d(${parallaxOffset.x}px, ${parallaxOffset.y}px, 0)`,
              transition: "transform 0.25s ease-out",
            }}
          >
            <span className="cu-float-shape cu-float-1">
              <MessageCircle size={22} />
            </span>
            <span className="cu-float-shape cu-float-2">
              <MessageSquare size={22} />
            </span>
            <span className="cu-float-shape cu-float-3" />
            <span className="cu-float-shape cu-float-4">
              <Sparkles size={20} />
            </span>
          </div>

          <div className="cu-hero-inner">
            <span className="cu-kicker">
              <MessageCircle size={13} />
              <span>Let&apos;s Talk</span>
            </span>

            <h1 className="cu-hero-heading">
              {HERO_WORDS.map((word, index) => (
                <span
                  key={`${word.text}-${index}`}
                  className={`cu-word ${word.accent ? "is-accent" : ""}`}
                  style={{ animationDelay: `${index * 65}ms` }}
                >
                  {word.text}
                </span>
              ))}
            </h1>

            <p className="cu-hero-sub">
              Whether you need a helping hand, want to become a service partner, or simply
              have a question, we&apos;re here to listen.
            </p>

            <button type="button" className="cu-scroll-cue" onClick={scrollToForm}>
              <span>Start a conversation</span>
              <ArrowDown size={15} className="cu-cue-arrow" />
            </button>
          </div>
        </section>

        {/* SECTION 2 — INTERACTIVE CONTACT FORM */}
        <ContactFormSection
          enquiryType={enquiryType}
          onEnquiryTypeChange={setEnquiryType}
          sectionRef={formRef}
          isVisible={formVisible}
        />

        {/* SECTION 3 — HOW CAN WE HELP YOU? */}
        <HelpOptionsSection
          selectedType={enquiryType}
          onSelectOption={handleSelectHelpOption}
          sectionRef={helpRef}
          isVisible={helpVisible}
        />

        {/* SECTION 4 — FREQUENTLY ASKED QUESTIONS */}
        <ContactFaqSection sectionRef={faqRef} isVisible={faqVisible} />

        {/* SECTION 5 — FINAL CTA */}
        <section className="cu-cta-section" aria-label="Contact Our Team">
          <span className="cu-cta-bubble cu-cta-bubble-1" aria-hidden="true">
            <MessageCircle size={22} />
          </span>
          <span className="cu-cta-bubble cu-cta-bubble-2" aria-hidden="true">
            <MessageSquare size={22} />
          </span>

          <div
            ref={ctaRef}
            className={`cu-cta-inner cu-reveal ${ctaVisible ? "is-visible" : ""}`}
          >
            <h2>We&apos;re Just a Message Away!</h2>
            <p>
              Have something else in mind? Get in touch and let&apos;s find the right way
              forward.
            </p>
            <button type="button" className="cu-cta-btn" onClick={scrollToForm}>
              <span>Contact Our Team</span>
              <ArrowRight size={17} />
            </button>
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
