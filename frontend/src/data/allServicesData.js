import { mostBookedServicesDemo } from "./mostBookedData";
import { homeRepairsServicesDemo } from "./homeRepairsData";
import { educationServicesData } from "./educationServicesData";
import discoverBeautyWellness from "../assets/discover-beauty-wellness.jpg";
import discoverHomeCleaning from "../assets/discover-home-cleaning.jpg";
import acRepairingCard from "../assets/ac-repairing-card.jpg";
import personalHomeTutorCard from "../assets/personal-home-tutor-card.jpg";
import bathroomDeepCleaningCard from "../assets/bathroom-deep-cleaning-card.jpg";

export const SERVICE_CATEGORIES = [
  {
    id: "Beauty & Wellness",
    title: "Beauty & Wellness",
    description: "Hair care, relaxing body massage, and bridal styling at home.",
    image: discoverBeautyWellness,
  },
  {
    id: "Repairing & Maintenance",
    title: "Repairing & Maintenance",
    description: "AC servicing, electrical repairs, plumbing, and home appliance fixes.",
    image: acRepairingCard,
  },
  {
    id: "Home Cleaning",
    title: "Home Cleaning",
    description: "Deep bathroom sanitization and upholstery sofa cleaning.",
    image: discoverHomeCleaning,
  },
  {
    id: "Education",
    title: "Education",
    description: "1-on-1 home tutoring across school subjects and spoken English.",
    image: personalHomeTutorCard,
  },
];

export const POPULAR_SEARCH_SUGGESTIONS = [
  "AC Servicing",
  "Hair Spa",
  "Sofa Cleaning",
  "Mathematics Tutoring",
];

// Exclude painting, carpentry, wall putty, wall-crack repair, and waterproofing per catalogue rules
const EXCLUDED_SERVICE_REGEX =
  /\b(paint|painting|repaint|repainting|painter|carpenter|carpentry|wall[- ]?putty|wall[- ]?crack|waterproof|waterproofing|dampness)\b/i;

function isAllowedService(name = "") {
  return !EXCLUDED_SERVICE_REGEX.test(String(name));
}

function toSlug(name = "") {
  return name
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeCategory(category) {
  if (category === "Home Repairs & Upgrades") return "Repairing & Maintenance";
  return category;
}

const rawCombined = [
  ...mostBookedServicesDemo.filter((s) => s.id !== "svc-home-tutoring"),
  ...homeRepairsServicesDemo.filter((s) => s.name !== "AC Servicing"),
  ...educationServicesData,
];

// Deduplicate by normalized name and strip demo pricing/ratings
const seenNames = new Set();

export const ALL_SERVICES_CATALOGUE = rawCombined
  .filter((item) => isAllowedService(item.name))
  .reduce((acc, item) => {
    const key = item.name.trim().toLowerCase();
    if (seenNames.has(key)) return acc;
    seenNames.add(key);

    acc.push({
      id: item.id,
      slug: item.slug || toSlug(item.name),
      name: item.name,
      category: normalizeCategory(item.category),
      description: item.description || "",
      variants: Array.isArray(item.variants) ? item.variants : [],
      image:
        item.id === "svc-bathroom-cleaning"
          ? bathroomDeepCleaningCard
          : item.image,
    });
    return acc;
  }, []);

const POPULAR_IDS = [
  "svc-hair-spa",
  "svc-ac-servicing",
  "svc-bathroom-cleaning",
  "edu-personal-tutor",
  "svc-full-body-massage",
  "hr-tap-faucet-repair",
  "svc-sofa-cleaning",
  "svc-bridal-makeup",
];

export const POPULAR_SERVICES_LIST = POPULAR_IDS.map((id) =>
  ALL_SERVICES_CATALOGUE.find((svc) => svc.id === id)
).filter(Boolean);
