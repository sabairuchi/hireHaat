import CategoryLandingTemplate from "../../components/services/CategoryLandingTemplate";
import acTechnicianHero from "../../assets/ac-technician-hero.jpg";

const WHY_CARDS = [
  {
    title: "Focused Home Repairs",
    description:
      "Explore AC servicing, electrical repairs, plumbing, fan installation, and geyser servicing.",
  },
  {
    title: "Document-Reviewed Technicians",
    description:
      "Registered technicians submit mandatory identity and address proof for administrative review.",
  },
  {
    title: "Clear Service Scope",
    description:
      "View supported options (such as Split AC / Window AC) directly on each service details page.",
  },
];

const FAQS = [
  {
    id: "rm-faq-1",
    question: "What Repairing & Maintenance services are listed on HireHaat?",
    answer:
      "Active services include AC Servicing, Electrical Repair, Plumbing Repair, Fan Installation, Plumber Consultation, Electrician Consultation, Tap & Faucet Repair, and Geyser Repair.",
  },
  {
    id: "rm-faq-2",
    question: "Does HireHaat offer painting, carpentry, or wall-crack repair?",
    answer:
      "No. Painting, carpentry, wall-crack repair, wall putty, and waterproofing are excluded from the HireHaat service catalogue.",
  },
  {
    id: "rm-faq-3",
    question: "How do I view details for a specific repair service?",
    answer:
      "Click Explore Service on any card above to open its dedicated Service Details page.",
  },
];

export default function RepairingMaintenance() {
  return (
    <CategoryLandingTemplate
      categorySlug="repairing-and-maintenance"
      categoryName="Repairing & Maintenance"
      badgeText="Repairing & Maintenance"
      heroTitle="Expert Hands for Every Home Repair"
      heroSubtitle="Explore active AC servicing, electrical, plumbing, and appliance repair listings managed on HireHaat."
      heroImage={acTechnicianHero}
      heroAlt="HireHaat Repairing & Maintenance Services"
      searchPlaceholder="Search repair & maintenance services..."
      catalogueTitle="Repairing & Maintenance Catalogue"
      catalogueSubtitle="Select any active repair service below to inspect supported options and details."
      providersTitle="Repair & Maintenance Specialists"
      providersSubtitle="Published professionals listed under Repairing & Maintenance on HireHaat."
      whyCards={WHY_CARDS}
      faqs={FAQS}
    />
  );
}
