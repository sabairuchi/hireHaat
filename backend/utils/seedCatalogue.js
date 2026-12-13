import ServiceCategory from "../models/serviceCategory.js";
import Service from "../models/service.js";

const INITIAL_CATEGORIES = [
  {
    name: "Beauty & Wellness",
    slug: "beauty-and-wellness",
    description: "Hair care, relaxing body massage, and bridal styling at home.",
    displayOrder: 1,
    isActive: true,
  },
  {
    name: "Repairing & Maintenance",
    slug: "repairing-and-maintenance",
    description: "AC servicing, electrical repairs, plumbing, and home appliance fixes.",
    displayOrder: 2,
    isActive: true,
  },
  {
    name: "Home Cleaning",
    slug: "home-cleaning",
    description: "Deep bathroom sanitization and upholstery sofa cleaning.",
    displayOrder: 3,
    isActive: true,
  },
  {
    name: "Education",
    slug: "education",
    description: "1-on-1 home tutoring across school subjects and spoken English.",
    displayOrder: 4,
    isActive: true,
  },
];

const INITIAL_SERVICES = [
  // Beauty & Wellness
  {
    name: "Hair Spa",
    slug: "hair-spa",
    categorySlug: "beauty-and-wellness",
    shortDescription: "Nourishing scalp massage, steam therapy, and hair conditioning at home.",
    fullDescription:
      "Relaxing salon-grade hair spa treatment at home including deep conditioning, gentle scalp massage, and steam nourishment.",
    displayOrder: 1,
    isPopular: true,
  },
  {
    name: "Full Body Massage",
    slug: "full-body-massage",
    categorySlug: "beauty-and-wellness",
    shortDescription: "Restorative full body massage therapy in the comfort of your home.",
    fullDescription:
      "Therapeutic full body massage session designed to relieve muscle tension and restore everyday energy at home.",
    displayOrder: 2,
    isPopular: true,
  },
  {
    name: "Bridal Makeup",
    slug: "bridal-makeup",
    categorySlug: "beauty-and-wellness",
    shortDescription: "Complete bridal styling, HD makeup, and hair draping by experienced artists.",
    fullDescription:
      "Tailored bridal makeup and styling service covering skin prep, long-wear makeup application, hair styling, and outfit draping.",
    displayOrder: 3,
    isPopular: true,
  },

  // Repairing & Maintenance
  {
    name: "AC Servicing",
    slug: "ac-servicing",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "Thorough Split AC and Window AC cleaning, filter wash, and cooling check.",
    fullDescription:
      "Comprehensive AC servicing covering indoor coil cleaning, filter wash, drain line check, and cooling efficiency inspection for Split and Window units.",
    variants: ["Split AC", "Window AC"],
    displayOrder: 4,
    isPopular: true,
  },
  {
    name: "Electrical Repair",
    slug: "electrical-repair",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "Safe troubleshooting for switches, sockets, MCBs, and home wiring.",
    fullDescription:
      "Reliable electrical repair for faulty switches, sockets, circuit breakers, lighting fixtures, and domestic wiring checks.",
    displayOrder: 5,
    isPopular: false,
  },
  {
    name: "Plumbing Repair",
    slug: "plumbing-repair",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "Leak detection, pipe fitting repairs, and drainage troubleshooting.",
    fullDescription:
      "Dependable plumbing repair for pipe leaks, joint sealing, drainage blockages, and bathroom or kitchen fixture issues.",
    displayOrder: 6,
    isPopular: false,
  },
  {
    name: "Fan Installation",
    slug: "fan-installation",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "Precision mounting and wiring for ceiling fans and exhaust fans.",
    fullDescription:
      "Safe installation and regulator connection for ceiling fans and exhaust fans with balanced mounting and testing.",
    variants: ["Ceiling Fan", "Exhaust Fan"],
    displayOrder: 7,
    isPopular: false,
  },
  {
    name: "Plumber Consultation",
    slug: "plumber-consultation",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "On-site leak check and pipe survey before major plumbing work.",
    fullDescription:
      "Structured plumbing inspection including leak checks and pipe layout surveys to diagnose hidden water line issues.",
    variants: ["Leak Check", "Pipe Survey"],
    displayOrder: 8,
    isPopular: false,
  },
  {
    name: "Electrician Consultation",
    slug: "electrician-consultation",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "Home wiring audit and electrical load assessment by certified pros.",
    fullDescription:
      "Detailed electrical inspection covering wiring safety audits and load checks for appliances and home upgrades.",
    variants: ["Wiring Audit", "Load Check"],
    displayOrder: 9,
    isPopular: false,
  },
  {
    name: "Tap & Faucet Repair",
    slug: "tap-and-faucet-repair",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "Washer fixes, dripping tap repairs, and new mixer installations.",
    fullDescription:
      "Quick repair and replacement for leaking taps, worn washers, and modern bathroom or kitchen mixer faucets.",
    variants: ["Washer Fix", "New Mixer"],
    displayOrder: 10,
    isPopular: true,
  },
  {
    name: "Geyser Repair",
    slug: "geyser-repair",
    categorySlug: "repairing-and-maintenance",
    shortDescription: "Thermostat, heating element, and safety valve servicing for geysers.",
    fullDescription:
      "Complete inspection and repair for storage and instant water geysers including thermostat and heating element checks.",
    variants: ["Storage", "Instant"],
    displayOrder: 11,
    isPopular: false,
  },

  // Home Cleaning
  {
    name: "Bathroom Deep Cleaning",
    slug: "bathroom-deep-cleaning",
    categorySlug: "home-cleaning",
    shortDescription: "Intensive tile descaling, fixture sanitization, and stain removal.",
    fullDescription:
      "Deep bathroom sanitization covering wall tiles, floor scrubbing, hard-water stain removal, and fixture disinfection.",
    displayOrder: 12,
    isPopular: true,
  },
  {
    name: "Sofa Cleaning",
    slug: "sofa-cleaning",
    categorySlug: "home-cleaning",
    shortDescription: "Fabric vacuuming, shampooing, and upholstery spot extraction.",
    fullDescription:
      "Deep upholstery cleaning for fabric sofas using gentle foam shampooing, extraction, and dust-mite removal.",
    displayOrder: 13,
    isPopular: true,
  },

  // Education
  {
    name: "Personal Home Tutor",
    slug: "personal-home-tutor",
    categorySlug: "education",
    shortDescription:
      "Dedicated 1-on-1 home study support tailored to your child's pace, school syllabus, and daily homework routine.",
    fullDescription:
      "Dedicated 1-on-1 home study support tailored to your child's pace, school syllabus, and daily homework routine.",
    displayOrder: 14,
    isPopular: true,
  },
  {
    name: "Mathematics Tutoring",
    slug: "mathematics-tutoring",
    categorySlug: "education",
    shortDescription:
      "Concept-first coaching in algebra, geometry, calculus, and exam problem-solving across school boards.",
    fullDescription:
      "Concept-first coaching in algebra, geometry, calculus, and exam problem-solving across school boards.",
    displayOrder: 15,
    isPopular: false,
  },
  {
    name: "Science Tutoring",
    slug: "science-tutoring",
    categorySlug: "education",
    shortDescription:
      "Interactive physics, chemistry, and biology guidance focused on clarity, experiments, and board readiness.",
    fullDescription:
      "Interactive physics, chemistry, and biology guidance focused on clarity, experiments, and board readiness.",
    displayOrder: 16,
    isPopular: false,
  },
  {
    name: "English Tutoring",
    slug: "english-tutoring",
    categorySlug: "education",
    shortDescription:
      "Reading comprehension, grammar fluency, structured writing, and confident spoken communication at home.",
    fullDescription:
      "Reading comprehension, grammar fluency, structured writing, and confident spoken communication at home.",
    displayOrder: 17,
    isPopular: false,
  },
];

let seedPromise = null;

export async function ensureCatalogueSeeded() {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const existingCategoryCount = await ServiceCategory.countDocuments({});
    if (existingCategoryCount === 0) {
      await ServiceCategory.insertMany(INITIAL_CATEGORIES);
    }

    const existingServiceCount = await Service.countDocuments({});
    if (existingServiceCount === 0) {
      const categories = await ServiceCategory.find({}).lean();
      const categoryBySlug = new Map(categories.map((cat) => [cat.slug, cat._id]));

      const docs = INITIAL_SERVICES.map((svc) => {
        const categoryId = categoryBySlug.get(svc.categorySlug);
        if (!categoryId) return null;
        return {
          name: svc.name,
          slug: svc.slug,
          category: categoryId,
          shortDescription: svc.shortDescription,
          fullDescription: svc.fullDescription,
          variants: svc.variants || [],
          displayOrder: svc.displayOrder,
          isPopular: Boolean(svc.isPopular),
          isActive: true,
        };
      }).filter(Boolean);

      if (docs.length > 0) {
        await Service.insertMany(docs);
      }
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });

  return seedPromise;
}
