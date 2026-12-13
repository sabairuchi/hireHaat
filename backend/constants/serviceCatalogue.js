export const CURATED_CATEGORIES = [
  "Beauty & Wellness",
  "Repairing & Maintenance",
  "Home Cleaning",
  "Education",
];

export const CURATED_SERVICES_BY_CATEGORY = {
  "Beauty & Wellness": ["Hair Spa", "Full Body Massage", "Bridal Makeup"],
  "Repairing & Maintenance": [
    "AC Servicing",
    "Electrical Repair",
    "Plumbing Repair",
    "Fan Installation",
    "Plumber Consultation",
    "Electrician Consultation",
    "Tap & Faucet Repair",
    "Geyser Repair",
  ],
  "Home Cleaning": ["Bathroom Deep Cleaning", "Sofa Cleaning"],
  Education: [
    "Personal Home Tutor",
    "Mathematics Tutoring",
    "Science Tutoring",
    "English Tutoring",
  ],
};

export const ALL_ALLOWED_CURATED_SERVICES = Object.values(
  CURATED_SERVICES_BY_CATEGORY
).flat();
