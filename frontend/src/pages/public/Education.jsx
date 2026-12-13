import CategoryLandingTemplate from "../../components/services/CategoryLandingTemplate";
import personalHomeTutorCard from "../../assets/personal-home-tutor-card.jpg";

const WHY_CARDS = [
  {
    title: "1-on-1 Home Tutoring",
    description:
      "Explore Personal Home Tutor, Mathematics, Science, and English tutoring listings.",
  },
  {
    title: "Document-Reviewed Tutors",
    description:
      "Registered tutors submit mandatory identity and address proof for administrative review.",
  },
  {
    title: "Transparent Discovery",
    description:
      "Only currently active Education services are displayed, with no fabricated ratings or fees.",
  },
];

const FAQS = [
  {
    id: "edu-faq-1",
    question: "Which Education services are listed on HireHaat?",
    answer:
      "Active Education services in the catalogue include Personal Home Tutor, Mathematics Tutoring, Science Tutoring, and English Tutoring.",
  },
  {
    id: "edu-faq-2",
    question: "How can I learn more about a tutoring subject?",
    answer:
      "Click Explore Service on any tutoring card above to open its dedicated Service Details page.",
  },
  {
    id: "edu-faq-3",
    question: "How are tutors verified on HireHaat?",
    answer:
      "Tutors registering through the Provider Portal submit mandatory Identity Proof and Address Proof documents for admin review.",
  },
];

export default function Education() {
  return (
    <CategoryLandingTemplate
      categorySlug="education"
      categoryName="Education"
      badgeText="Education & Tutoring"
      heroTitle="Learning That Comes to You"
      heroSubtitle="Discover active 1-on-1 home tutoring across Mathematics, Science, English, and school homework support."
      heroImage={personalHomeTutorCard}
      heroAlt="HireHaat Home Tutoring & Education Services"
      searchPlaceholder="Search education & tutoring services..."
      catalogueTitle="Education & Tutoring Catalogue"
      catalogueSubtitle="Select any active tutoring service below to view full details on its dedicated service page."
      providersTitle="Education & Tutoring Specialists"
      providersSubtitle="Published tutors and educators listed under Education on HireHaat."
      whyCards={WHY_CARDS}
      faqs={FAQS}
    />
  );
}
