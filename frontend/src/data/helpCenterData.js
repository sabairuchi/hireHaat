export const HELP_SUGGESTIONS = [
  "Booking",
  "Refund",
  "Login",
  "Provider Verification",
];

export const SUPPORT_AUDIENCE_CARDS = [
  {
    id: "customer",
    badge: "For Customers",
    title: "Customer Support",
    description:
      "Guidance on registration, exploring services, saved addresses, and booking or refund policies.",
    targetCategory: "account-login",
    topics: [
      "Account registration and login",
      "Finding and exploring services",
      "Booking and scheduling",
      "Payments and refunds",
      "Cancellation and rescheduling",
      "Reviews and ratings",
    ],
  },
  {
    id: "provider",
    badge: "For Service Partners",
    title: "Service Provider Support",
    description:
      "Help with partner onboarding, profile details, mandatory document uploads, and verification status.",
    targetCategory: "provider-verification",
    topics: [
      "Provider registration and login",
      "Profile setup",
      "Identity and address document submission",
      "Verification and approval status",
      "Managing services and bookings",
      "Account-related questions",
    ],
  },
];

export const HELP_CATEGORIES = [
  {
    id: "account-login",
    title: "Account & Login",
    description: "Creating a customer or partner account, signing in, and password recovery.",
    iconName: "user",
  },
  {
    id: "finding-services",
    title: "Finding Services",
    description: "Browsing categories, searching services, and viewing curated professionals.",
    iconName: "search",
  },
  {
    id: "bookings-scheduling",
    title: "Bookings & Scheduling",
    description: "How service bookings, scheduling, and cancellations are handled.",
    iconName: "calendar",
  },
  {
    id: "payments-refunds",
    title: "Payments & Refunds",
    description: "Current payment status, refund eligibility rules, and payment-issue reporting.",
    iconName: "creditCard",
  },
  {
    id: "provider-verification",
    title: "Provider Verification",
    description: "Draft, Pending, Approved, and Rejected verification lifecycle explained.",
    iconName: "shield",
  },
  {
    id: "profile-documents",
    title: "Profile & Documents",
    description: "Uploading Identity Proof and Address Proof (PDF, JPEG, PNG up to 5 MB).",
    iconName: "fileText",
  },
  {
    id: "reviews-ratings",
    title: "Reviews & Ratings",
    description: "How HireHaat approaches genuine feedback and future review moderation.",
    iconName: "star",
  },
  {
    id: "account-security",
    title: "Account Security",
    description: "Password resets, session cookies, and account suspension or privacy controls.",
    iconName: "lock",
  },
];

export const HELP_FAQS = [
  {
    id: "create-account",
    categoryId: "account-login",
    question: "How do I create a HireHaat account?",
    answer:
      "Customers can register via the Customer Sign Up page (/register) using their full name, email address, phone number, and password. Service professionals can register separately through the Provider Portal (/provider/register).",
    links: [
      { label: "Customer Sign Up", to: "/register" },
      { label: "Provider Registration", to: "/provider/register" },
    ],
  },
  {
    id: "reset-password",
    categoryId: "account-security",
    question: "How can I reset my password?",
    answer:
      "Use the Forgot Password page (/forgot-password) and enter your registered email address. If an account exists, HireHaat sends a time-limited password reset link to your email.",
    links: [
      { label: "Forgot Password", to: "/forgot-password" },
      { label: "Privacy Policy", to: "/privacy-policy" },
    ],
  },
  {
    id: "find-provider",
    categoryId: "finding-services",
    question: "How do I find a service provider?",
    answer:
      "You can explore available service categories and individual services on the All Services page (/services), or browse admin-curated professionals on the Professionals directory (/professionals).",
    links: [
      { label: "All Services", to: "/services" },
      { label: "Browse Professionals", to: "/professionals" },
    ],
  },
  {
    id: "manage-cancel-booking",
    categoryId: "bookings-scheduling",
    question: "How can I manage or cancel my booking?",
    answer:
      "Online booking checkout and self-service booking management are not yet active in the current HireHaat build. Once live bookings are enabled, cancellation rules will follow our Refund & Cancellation Policy and Terms & Conditions.",
    links: [
      { label: "Refund & Cancellation Policy", to: "/refund-policy" },
      { label: "Terms & Conditions", to: "/terms-and-conditions" },
    ],
  },
  {
    id: "provider-cancels",
    categoryId: "bookings-scheduling",
    question: "What happens if a provider cancels?",
    answer:
      "As outlined in our Refund & Cancellation Policy, if an assigned provider cannot fulfil a confirmed appointment, affected customers should contact HireHaat support for rescheduling assistance or an eligibility review.",
    links: [
      { label: "Refund & Cancellation Policy", to: "/refund-policy" },
      { label: "Contact Us", to: "/contact" },
    ],
  },
  {
    id: "request-refund",
    categoryId: "payments-refunds",
    question: "How can I request a refund?",
    answer:
      "Online payments are not yet processed on the current platform. Where applicable under future payment releases, refunds are not automatic and are reviewed based on booking status, payment status, and our Refund & Cancellation Policy.",
    links: [
      { label: "Refund & Cancellation Policy", to: "/refund-policy" },
      { label: "Contact Us", to: "/contact" },
    ],
  },
  {
    id: "submit-verification-docs",
    categoryId: "profile-documents",
    question: "How do providers submit verification documents?",
    answer:
      "Signed-in service providers can open their Provider Dashboard (/provider/dashboard) and upload both mandatory documents: Identity Proof and Address Proof. Supported formats are PDF, JPEG, and PNG (up to 5 MB per file).",
    links: [{ label: "Provider Portal", to: "/provider/login" }],
  },
  {
    id: "check-verification-status",
    categoryId: "provider-verification",
    question: "How can I check my verification status?",
    answer:
      "Your current verification status (Draft, Pending, Approved, or Rejected) is displayed directly inside your Provider Dashboard (/provider/dashboard) once you sign in.",
    links: [{ label: "Provider Login", to: "/provider/login" }],
  },
  {
    id: "verification-rejected",
    categoryId: "provider-verification",
    question: "What happens if my provider verification is rejected?",
    answer:
      "If an administrator rejects your verification request, the rejection reason is shown in your Provider Dashboard. You can replace your Identity Proof or Address Proof documents and resubmit your profile for review.",
    links: [{ label: "Provider Login", to: "/provider/login" }],
  },
  {
    id: "reviews-policy",
    categoryId: "reviews-ratings",
    question: "How does HireHaat handle reviews and ratings?",
    answer:
      "Customer review submission is not yet enabled on the current build. When launched, reviews are intended to reflect genuine marketplace experiences and may be moderated under our Terms & Conditions.",
    links: [{ label: "Terms & Conditions", to: "/terms-and-conditions" }],
  },
  {
    id: "contact-support",
    categoryId: "account-login",
    question: "How can I contact HireHaat support?",
    answer:
      "You can submit an enquiry anytime using our Contact Us form (/contact). Select your enquiry type (Customer Support, Become a Service Partner, General Enquiry, or Technical Support) and our admin team will review it.",
    links: [{ label: "Contact Us", to: "/contact" }],
  },
];
