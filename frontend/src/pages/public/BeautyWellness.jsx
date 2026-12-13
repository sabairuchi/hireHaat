import CategoryLandingTemplate from "../../components/services/CategoryLandingTemplate";
import discoverBeautyWellness from "../../assets/discover-beauty-wellness.jpg";

const WHY_CARDS = [
  {
    title: "At-Home Comfort",
    description:
      "Explore salon, spa, and bridal styling services designed for convenient home visits.",
  },
  {
    title: "Document-Reviewed Partners",
    description:
      "Registered service partners submit mandatory identity and address proof for admin review.",
  },
  {
    title: "Transparent Listings",
    description:
      "Only currently active Beauty & Wellness services are displayed, with no fabricated pricing.",
  },
];

const FAQS = [
  {
    id: "bw-faq-1",
    question: "Which Beauty & Wellness services are available on HireHaat?",
    answer:
      "All currently active Beauty & Wellness services managed in the HireHaat catalogue—such as Hair Spa, Full Body Massage, and Bridal Makeup—appear above.",
  },
  {
    id: "bw-faq-2",
    question: "Can I book a beauty appointment online right now?",
    answer:
      "Online booking checkout is not yet enabled on this build. You can inspect service details, browse curated professionals, or contact HireHaat support.",
  },
  {
    id: "bw-faq-3",
    question: "How does HireHaat verify Beauty & Wellness partners?",
    answer:
      "Registered partners upload Identity Proof and Address Proof documents in their Provider Dashboard for administrative verification.",
  },
];

export default function BeautyWellness() {
  return (
    <CategoryLandingTemplate
      categorySlug="beauty-and-wellness"
      categoryName="Beauty & Wellness"
      badgeText="Beauty & Wellness"
      heroTitle="Your Beauty, Your Comfort, Your Way"
      heroSubtitle="Discover active at-home hair spa, massage, and bridal styling services listed transparently on HireHaat."
      heroImage={discoverBeautyWellness}
      heroAlt="HireHaat Beauty & Wellness Services"
      searchPlaceholder="Search beauty & wellness services..."
      catalogueTitle="Beauty & Wellness Catalogue"
      catalogueSubtitle="Select any active service below to view full details on its dedicated service page."
      providersTitle="Beauty & Wellness Specialists"
      providersSubtitle="Published professionals listed under Beauty & Wellness on HireHaat."
      whyCards={WHY_CARDS}
      faqs={FAQS}
    />
  );
}
