export const PRIVACY_LAST_UPDATED = "December 7, 2026";

export const PRIVACY_HIGHLIGHTS = [
  {
    id: "your-info",
    title: "Your Information",
    description:
      "Only account, profile, address, and verification details submitted through HireHaat forms are collected.",
    iconName: "file",
  },
  {
    id: "how-used",
    title: "How We Use It",
    description:
      "Used to authenticate sessions, manage profiles and addresses, review partner documents, and send reset emails.",
    iconName: "sliders",
  },
  {
    id: "your-choices",
    title: "Your Privacy Choices",
    description:
      "Update profile or address details in your dashboard, log out to clear refresh cookies, or contact us with requests.",
    iconName: "shield",
  },
];

export const PRIVACY_SECTIONS = [
  {
    id: "introduction",
    number: "01",
    title: "Introduction",
    paragraphs: [
      "This Privacy Policy explains how the HireHaat platform handles personal information across our customer, service partner, and public web interfaces.",
      "Statements in this document reflect the technical behavior currently implemented in the HireHaat frontend and backend codebase. Items that require operational or legal confirmation are clearly marked for project-owner review.",
    ],
  },
  {
    id: "information-we-collect",
    number: "02",
    title: "Information We Collect",
    paragraphs: [
      "HireHaat collects information directly submitted by users when registering an account, updating a profile or service address, uploading provider verification documents, or requesting a password reset.",
      "No online payment card, UPI, or bank account collection is implemented in the current version of the platform.",
    ],
  },
  {
    id: "information-provided-by-users",
    number: "03",
    title: "Information Provided by Users",
    paragraphs: [
      "During Customer or Provider registration, HireHaat collects your Full Name, Email Address, Phone Number, Password (hashed before storage), and selected account role (customer or provider).",
      "In the Customer Dashboard, customers may optionally save service addresses including address label (Home, Work, or Other), house/flat number, street, city, state, 6-digit PIN code, and an optional landmark.",
      "In the Provider Dashboard, service partners may provide a business or service title, service description, years of experience, and service areas.",
    ],
  },
  {
    id: "account-and-authentication",
    number: "04",
    title: "Account and Authentication Information",
    paragraphs: [
      "For account access and security, HireHaat stores your role (customer, provider, or admin), account status (active, suspended, or deactivated), email verification flag, last login timestamp, hashed refresh-token reference, and temporary hashed password-reset token metadata when a reset is requested.",
    ],
  },
  {
    id: "provider-verification-documents",
    number: "05",
    title: "Provider Verification Documents",
    paragraphs: [
      "Service partners must upload two mandatory verification documents before submitting their profile for review: Identity Proof and Address Proof.",
      "Accepted file formats are PDF, JPEG, and PNG up to 5 MB each. Files are validated by file signature and MIME type, assigned a generated identifier and SHA-256 checksum, and stored on the backend server for review by authorized administrators (with status tracked as draft, pending, approved, or rejected).",
    ],
  },
  {
    id: "how-we-use-information",
    number: "06",
    title: "How We Use Information",
    paragraphs: [
      "Information is used to create and authenticate customer and provider accounts, enforce role-based access to dashboards, store and manage customer service addresses, evaluate provider verification submissions, and deliver password-reset links when requested.",
    ],
  },
  {
    id: "how-information-is-shared",
    number: "07",
    title: "How Information Is Shared",
    paragraphs: [
      "Provider profile information and uploaded verification documents are accessible to authorized HireHaat administrators for onboarding and account-status governance.",
    ],
    ownerReviewNote:
      "Owner / Legal Review Required: Confirm whether HireHaat shares or discloses personal information with any external business partners or affiliates, and add a formal statement on whether personal data is sold.",
  },
  {
    id: "third-party-services",
    number: "08",
    title: "Third-Party Services and Integrations",
    paragraphs: [
      "The current HireHaat implementation integrates with the following external services:",
      "• MongoDB (database storage for user accounts, profiles, addresses, and verification metadata).\n• Resend Email API (used when configured on the backend to send password-reset emails).\n• OpenStreetMap Nominatim (used in the browser only when a visitor explicitly triggers location detection to resolve coordinates into a readable locality).",
    ],
  },
  {
    id: "cookies-tokens-technologies",
    number: "09",
    title: "Cookies, Tokens and Similar Technologies",
    paragraphs: [
      "HireHaat uses short-lived JWT access tokens held strictly in browser memory (never persisted in localStorage) alongside an httpOnly, sameSite=lax refreshToken cookie (set with secure=true in production) to keep authenticated sessions active across page reloads.",
      "Browser localStorage is used only for a non-sensitive boolean session indicator (hirehaat_session_active) and an optional selected locality preference (hirehaat_confirmed_location). Passwords are never stored in localStorage.",
    ],
  },
  {
    id: "data-storage-security",
    number: "10",
    title: "Data Storage and Security",
    paragraphs: [
      "Account passwords are hashed using bcryptjs before storage, and refresh tokens and password-reset tokens are hashed using SHA-256. Backend endpoints apply Helmet security headers, CORS origin controls, and request rate limiting.",
      "No method of electronic storage or transmission is completely immune to risk, and HireHaat does not claim third-party security certifications unless formally obtained and published.",
    ],
  },
  {
    id: "data-retention",
    number: "11",
    title: "Data Retention",
    paragraphs: [
      "Password-reset tokens expire automatically after 15 minutes and are cleared upon use or failed email delivery. Refresh tokens expire after 7 days or when you log out.",
    ],
    ownerReviewNote:
      "Owner / Legal Review Required: Define and confirm exact retention timelines for inactive user accounts, deactivated accounts, and uploaded provider verification documents.",
  },
  {
    id: "user-rights-choices",
    number: "12",
    title: "User Rights and Choices",
    paragraphs: [
      "Authenticated customers can view and update their name, phone number, and saved addresses inside the Customer Dashboard. Authenticated providers can view and update their business profile and replace draft or rejected verification documents in the Provider Dashboard.",
    ],
    ownerReviewNote:
      "Owner / Legal Review Required: Confirm jurisdiction-specific privacy rights (such as India DPDP Act rights to correction, erasure, and grievance redressal).",
  },
  {
    id: "account-updates-deletion",
    number: "13",
    title: "Account Updates and Deletion Requests",
    paragraphs: [
      "Profile edits and customer address deletions take effect immediately through the Customer and Provider dashboards. Signing out clears your refresh session cookie and server-side refresh token hash.",
      "A self-service full account deletion endpoint is not yet implemented in the backend.",
    ],
    ownerReviewNote:
      "Owner / Legal Review Required: Specify the verified support channel and turnaround process for full account deletion or data-export requests.",
  },
  {
    id: "childrens-privacy",
    number: "14",
    title: "Children's Privacy",
    paragraphs: [
      "HireHaat's marketplace accounts are intended for adults and independent service professionals.",
    ],
    ownerReviewNote:
      "Owner / Legal Review Required: Confirm the minimum age threshold (e.g., 18 years) and parental-consent policy under applicable law.",
  },
  {
    id: "changes-to-policy",
    number: "15",
    title: "Changes to This Privacy Policy",
    paragraphs: [
      "We may update this Privacy Policy as HireHaat features and legal requirements evolve. When updates are published, the Last Updated date at the top of this page will be revised accordingly.",
    ],
  },
  {
    id: "contact-us",
    number: "16",
    title: "Contact Us",
    paragraphs: [
      "If you have questions about this Privacy Policy or how your information is handled on HireHaat, please reach out through our Contact Us page.",
    ],
    ownerReviewNote:
      "Owner / Legal Review Required: Add the official HireHaat Grievance Officer / privacy contact email address and registered business address once finalized.",
  },
];
