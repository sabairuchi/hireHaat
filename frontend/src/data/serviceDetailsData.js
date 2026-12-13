import { ALL_SERVICES_CATALOGUE } from "./allServicesData";

export function getServiceBySlug(slug) {
  if (!slug) return null;
  return ALL_SERVICES_CATALOGUE.find((svc) => svc.slug === slug) || null;
}

export function getRelatedServices(service, limit = 6) {
  if (!service) return [];
  const sameCategory = ALL_SERVICES_CATALOGUE.filter(
    (item) => item.id !== service.id && item.category === service.category
  );
  const otherCategories = ALL_SERVICES_CATALOGUE.filter(
    (item) => item.id !== service.id && item.category !== service.category
  );
  return [...sameCategory, ...otherCategories].slice(0, limit);
}

export function buildServiceDetails(service, relatedServicesOverride = null) {
  if (!service) return null;

  const isAcServicing = service.slug === "ac-servicing";
  const hasVariants = Array.isArray(service.variants) && service.variants.length > 0;
  const shortDesc = service.shortDescription || service.description || "";
  const fullDesc = service.fullDescription || service.description || shortDesc;

  const heroTitleParts = isAcServicing
    ? [
        { text: "Keep ", highlight: false },
        { text: "Your Cool.", highlight: true },
        { text: " We've Got Your ", highlight: false },
        { text: "AC Covered.", highlight: true },
      ]
    : [
        { text: `${service.name} `, highlight: true },
        { text: "Made Simple for Your Home.", highlight: false },
      ];

  const heroSubtitle = isAcServicing
    ? shortDesc ||
      "Explore AC Servicing in HireHaat's Repairing & Maintenance catalogue, covering Split AC and Window AC units."
    : shortDesc ||
      `Explore ${service.name} in HireHaat's ${service.category} catalogue.`;

  const introHeading = isAcServicing
    ? "A Comfortable Home Starts with Better Care."
    : `Thoughtful ${service.name} for Everyday Peace of Mind.`;

  const introDescription =
    fullDesc ||
    (hasVariants
      ? `${service.name} is part of HireHaat's ${service.category} catalogue and lists support for ${service.variants.join(" and ")} configurations.`
      : `${service.name} is listed under HireHaat's ${service.category} category to help households discover verified service professionals.`);

  const includedItems = [
    {
      id: "category",
      title: `${service.category} Catalogue`,
      description: `Listed under HireHaat's ${service.category} category for straightforward discovery.`,
      iconName: "layers",
    },
    ...(hasVariants
      ? [
          {
            id: "variants",
            title: "Supported Service Options",
            description: `Catalogue options include ${service.variants.join(" and ")}.`,
            iconName: "sliders",
          },
        ]
      : [
          {
            id: "scope",
            title: "Clear Service Focus",
            description:
              service.description ||
              `Dedicated ${service.name} listing tailored for household needs.`,
            iconName: "sliders",
          },
        ]),
    {
      id: "verification",
      title: "Verified Partner Onboarding",
      description:
        "Service partners on HireHaat submit mandatory identity and address proof for verification.",
      iconName: "shield",
    },
    {
      id: "support",
      title: "Customer & Partner Portals",
      description:
        "Manage your HireHaat customer profile, saved addresses, or enquiries through dedicated portals.",
      iconName: "sparkles",
    },
  ];

  const faqs = [
    {
      id: "faq-1",
      question: `What is listed under ${service.name} on HireHaat?`,
      answer: hasVariants
        ? `${service.name} is listed in the ${service.category} category with catalogue options for ${service.variants.join(" and ")}.`
        : `${service.name} is part of HireHaat's ${service.category} category. ${service.description || "Additional service specifications will be connected when the live services API is enabled."}`,
    },
    {
      id: "faq-2",
      question: `How can I book ${service.name}?`,
      answer:
        "Select an approved service provider on this page, click Book Now, choose your preferred date, time slot, and service address, and pay online via Razorpay or Cash on Delivery (COD) from your Customer Dashboard.",
    },
    {
      id: "faq-3",
      question: "How does HireHaat verify service professionals?",
      answer:
        "Service partners register through the Provider Portal and submit mandatory Identity Proof and Address Proof documents for verification review.",
    },
    {
      id: "faq-4",
      question: "Where can I explore other services or ask a question?",
      answer:
        "You can browse all categories on the All Services page (/services) or reach out via the Contact Us page (/contact).",
    },
  ];

  return {
    heroTitleParts,
    heroSubtitle,
    introHeading,
    introDescription,
    includedItems,
    faqs,
    relatedServices: Array.isArray(relatedServicesOverride)
      ? relatedServicesOverride
      : getRelatedServices(service),
  };
}
