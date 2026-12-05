import acServicingCard from "../assets/ac-servicing-card.jpg";

/**
 * Most Booked Services — Structured Demo Catalog Data
 *
 * NOTE: This is clearly identified demo/placeholder data used while the
 * public services catalog API endpoint (e.g., GET /api/services?sort=most_booked)
 * is not yet wired to the backend.
 *
 * Schema is structured for seamless replacement with HireHaat API responses.
 */
export const mostBookedServicesDemo = [
  {
    id: "svc-hair-spa",
    slug: "hair-spa",
    name: "Hair Spa",
    category: "Beauty & Wellness",
    rating: 4.8,
    reviewCount: 184,
    startingPrice: 699,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-ac-servicing",
    slug: "ac-servicing",
    name: "AC Servicing",
    category: "Repairing & Maintenance",
    rating: 4.9,
    reviewCount: 312,
    startingPrice: 399,
    currency: "INR",
    image: acServicingCard,
    isDemo: true,
  },
  {
    id: "svc-bathroom-cleaning",
    slug: "bathroom-deep-cleaning",
    name: "Bathroom Deep Cleaning",
    category: "Home Cleaning",
    rating: 4.8,
    reviewCount: 245,
    startingPrice: 449,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-electrical-repair",
    slug: "electrical-repair",
    name: "Electrical Repair",
    category: "Repairing & Maintenance",
    rating: 4.7,
    reviewCount: 196,
    startingPrice: 199,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-home-tutoring",
    slug: "home-tutoring",
    name: "Home Tutoring",
    category: "Education",
    rating: 4.9,
    reviewCount: 128,
    startingPrice: 599,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-full-body-massage",
    slug: "full-body-massage",
    name: "Full Body Massage",
    category: "Beauty & Wellness",
    rating: 4.9,
    reviewCount: 274,
    startingPrice: 999,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-sofa-cleaning",
    slug: "sofa-cleaning",
    name: "Sofa Cleaning",
    category: "Home Cleaning",
    rating: 4.8,
    reviewCount: 163,
    startingPrice: 499,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-plumbing-repair",
    slug: "plumbing-repair",
    name: "Plumbing Repair",
    category: "Repairing & Maintenance",
    rating: 4.7,
    reviewCount: 209,
    startingPrice: 249,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-wall-painting",
    slug: "wall-painting",
    name: "Wall Painting",
    category: "Repairing & Maintenance",
    rating: 4.8,
    reviewCount: 147,
    startingPrice: 1499,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
  {
    id: "svc-bridal-makeup",
    slug: "bridal-makeup",
    name: "Bridal Makeup",
    category: "Beauty & Wellness",
    rating: 4.9,
    reviewCount: 156,
    startingPrice: 4999,
    currency: "INR",
    image:
      "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=800&q=80",
    isDemo: true,
  },
];
