import { ArrowRight, Briefcase, Headphones, MessageCircle } from "lucide-react";

const HELP_OPTIONS = [
  {
    id: "Customer Support",
    title: "CUSTOMER SUPPORT",
    description: "Need help with your account, bookings or services?",
    icon: Headphones,
  },
  {
    id: "Become a Service Partner",
    title: "BECOME A PARTNER",
    description: "Interested in offering your services through HireHaat?",
    icon: Briefcase,
  },
  {
    id: "General Enquiry",
    title: "GENERAL ENQUIRIES",
    description: "Have suggestions, feedback or other questions?",
    icon: MessageCircle,
  },
];

export default function HelpOptionsSection({
  selectedType,
  onSelectOption,
  sectionRef,
  isVisible,
}) {
  return (
    <section className="cu-help-section" aria-label="How Can We Help You">
      <div
        ref={sectionRef}
        className={`cu-section-inner cu-reveal ${isVisible ? "is-visible" : ""}`}
      >
        <header className="cu-section-head">
          <h2 className="cu-section-title">How Can We Help You?</h2>
          <p className="cu-section-sub">
            Choose a category below to pre-select your enquiry type and jump straight to the
            form.
          </p>
        </header>

        <div className="cu-help-grid">
          {HELP_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = selectedType === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`cu-help-card ${isSelected ? "is-selected" : ""}`}
                onClick={() => onSelectOption(option.id)}
              >
                <span className="cu-help-icon" aria-hidden="true">
                  <Icon size={21} />
                </span>
                <h3>{option.title}</h3>
                <p>{option.description}</p>
                <span className="cu-help-action">
                  <span>Select {option.id}</span>
                  <ArrowRight size={15} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
