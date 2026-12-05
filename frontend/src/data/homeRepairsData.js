import fanInstallationCard from "../assets/fan-installation-card.jpg";
import plumberConsultationCard from "../assets/plumber-consultation-card.jpg";
import electricianConsultationCard from "../assets/electrician-consultation-card.jpg";
import tapFaucetRepairCard from "../assets/tap-faucet-repair-card.jpg";
import acRepairingCard from "../assets/ac-repairing-card.jpg";

/**
 * Home Repairs & Upgrades — Structured Demo Service Data
 *
 * NOTE: Ratings, review counts, durations, and starting prices are clearly
 * marked demo data (`isDemo: true`) until live HireHaat backend endpoints
 * are connected.
 */
export const homeRepairsServicesDemo = [
  {
    id: "hr-fan-installation",
    name: "Fan Installation",
    category: "Home Repairs & Upgrades",
    rating: 4.8,
    reviewCount: 214,
    duration: "45 mins",
    startingPrice: 249,
    currency: "INR",
    variants: ["Ceiling Fan", "Exhaust Fan"],
    image: fanInstallationCard,
    isDemo: true,
  },
  {
    id: "hr-plumber-consultation",
    name: "Plumber Consultation",
    category: "Home Repairs & Upgrades",
    rating: 4.7,
    reviewCount: 168,
    duration: "30 mins",
    startingPrice: 149,
    currency: "INR",
    variants: ["Leak Check", "Pipe Survey"],
    image: plumberConsultationCard,
    isDemo: true,
  },
  {
    id: "hr-electrician-consultation",
    name: "Electrician Consultation",
    category: "Home Repairs & Upgrades",
    rating: 4.8,
    reviewCount: 192,
    duration: "30 mins",
    startingPrice: 149,
    currency: "INR",
    variants: ["Wiring Audit", "Load Check"],
    image: electricianConsultationCard,
    isDemo: true,
  },
  {
    id: "hr-tap-faucet-repair",
    name: "Tap & Faucet Repair",
    category: "Home Repairs & Upgrades",
    rating: 4.9,
    reviewCount: 310,
    duration: "40 mins",
    startingPrice: 199,
    currency: "INR",
    variants: ["Washer Fix", "New Mixer"],
    image: tapFaucetRepairCard,
    isDemo: true,
  },
  {
    id: "hr-ac-servicing",
    name: "AC Servicing",
    category: "Home Repairs & Upgrades",
    rating: 4.9,
    reviewCount: 425,
    duration: "60 mins",
    startingPrice: 399,
    currency: "INR",
    variants: ["Split AC", "Window AC"],
    image: acRepairingCard,
    isDemo: true,
  },
  {
    id: "hr-geyser-repair",
    name: "Geyser Repair",
    category: "Home Repairs & Upgrades",
    rating: 4.8,
    reviewCount: 189,
    duration: "50 mins",
    startingPrice: 299,
    currency: "INR",
    variants: ["Storage", "Instant"],
    image:
      "https://images.unsplash.com/photo-1517646287270-a5a9ca602e5c?auto=format&fit=crop&w=700&q=80",
    isDemo: true,
  },
];
