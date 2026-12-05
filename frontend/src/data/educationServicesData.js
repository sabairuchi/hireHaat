
import personalHomeTutorCard from "../assets/personal-home-tutor-card.jpg";
import mathematicsTutoringCard from "../assets/mathematics-tutoring-card.jpg";
import scienceTutoringCard from "../assets/science-tutoring-card.jpg";
import englishTutoringCard from "../assets/english-tutoring-card.jpg";

/**
 * Education Services — Structured Sample Catalog Data
 *
 * NOTE: Tutor profiles, ratings, reviews, and starting prices are intentionally
 * set to `null` until real tutor/pricing data is fetched from the backend API.
 */
export const educationServicesData = [
  {
    id: "edu-personal-tutor",
    name: "Personal Home Tutor",
    category: "Education",
    description:
      "Dedicated 1-on-1 home study support tailored to your child's pace, school syllabus, and daily homework routine.",
    tutorInfo: null,
    startingPrice: null,
    image: personalHomeTutorCard,
    isSample: true,
  },
  {
    id: "edu-mathematics",
    name: "Mathematics Tutoring",
    category: "Education",
    description:
      "Concept-first coaching in algebra, geometry, calculus, and exam problem-solving across school boards.",
    tutorInfo: null,
    startingPrice: null,
    image: mathematicsTutoringCard,
    isSample: true,
  },
  {
    id: "edu-science",
    name: "Science Tutoring",
    category: "Education",
    description:
      "Interactive physics, chemistry, and biology guidance focused on clarity, experiments, and board readiness.",
    tutorInfo: null,
    startingPrice: null,
    image: scienceTutoringCard,
    isSample: true,
  },
  {
    id: "edu-english",
    name: "English Tutoring",
    category: "Education",
    description:
      "Reading comprehension, grammar fluency, structured writing, and confident spoken communication at home.",
    tutorInfo: null,
    startingPrice: null,
    image: englishTutoringCard,
    isSample: true,
  },
];
