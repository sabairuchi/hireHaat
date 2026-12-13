export const REFUND_LAST_UPDATED = "December 7, 2026";

export const REFUND_PROCESS_STEPS = [
  {
    id: "step-1",
    step: "01",
    title: "Cancellation or Issue Request",
    description:
      "Submit a cancellation, rescheduling, or payment issue request through your account or Contact Us support.",
    iconName: "cancel",
  },
  {
    id: "step-2",
    step: "02",
    title: "Booking & Status Review",
    description:
      "HireHaat reviews the booking status, appointment timing, and payment status where applicable.",
    iconName: "reschedule",
  },
  {
    id: "step-3",
    step: "03",
    title: "Eligibility Confirmation",
    description:
      "Eligibility is assessed under the applicable policy terms and any provider-specific confirmation.",
    iconName: "payment",
  },
  {
    id: "step-4",
    step: "04",
    title: "Resolution or Refund",
    description:
      "Approved refunds are routed back through the applicable payment method or payment provider.",
    iconName: "support",
  },
];

export const ROLE_POLICY_CARDS = [
  {
    id: "customer-policy",
    badge: "For Customers",
    title: "Customer Cancellation & Refund Rights",
    points: [
      "Request cancellation or rescheduling before service delivery via your account or support.",
      "Report provider no-shows, unfulfilled appointments, or duplicate payment deductions.",
      "Receive clear status updates when a refund or dispute is reviewed by HireHaat support.",
    ],
  },
  {
    id: "provider-policy",
    badge: "For Service Providers",
    title: "Service Provider Responsibilities",
    points: [
      "Honour confirmed appointments or notify customers and support promptly if unable to fulfil.",
      "Coordinate rescheduling requests transparently based on genuine availability.",
      "Cooperate with HireHaat support when resolving customer complaints or no-show reports.",
    ],
  },
];

export const REFUND_SECTIONS = [
  {
    id: "overview",
    number: "01",
    title: "Overview",
    paragraphs: [
      "HireHaat operates as a multi-service marketplace connecting customers with independent service providers and facilitating service discovery and bookings.",
      "This Refund & Cancellation Policy explains how cancellations, appointment modifications, and refund requests are handled across the Platform. It should be read alongside our Terms & Conditions and Privacy Policy.",
    ],
    notice:
      "Platform Status Note: Online booking checkout and automated payment processing are not yet enabled in the current HireHaat build. No automatic online charges or automated refunds are processed until live booking and payment systems are launched.",
  },
  {
    id: "booking-cancellation",
    number: "02",
    title: "Booking Cancellation",
    paragraphs: [
      "When booking services through HireHaat, any cancellation request is governed by the booking's current status, the timing of the request, and the applicable cancellation terms shown at the time of booking.",
      "Users should review their booking details carefully before confirming an appointment or requesting a cancellation.",
    ],
  },
  {
    id: "customer-initiated-cancellation",
    number: "03",
    title: "Customer-Initiated Cancellation",
    paragraphs: [
      "Customers may request to cancel an upcoming booking through their HireHaat account (where booking management is enabled) or by contacting HireHaat support with their booking reference.",
      "Any applicable cancellation notice window or fee structure will be communicated clearly before a booking is confirmed.",
    ],
    notice:
      "Business Confirmation Required: Define specific customer cancellation cutoff windows (for example, hours before appointment) and any applicable cancellation charges before launching live bookings.",
  },
  {
    id: "provider-initiated-cancellation",
    number: "04",
    title: "Service Provider-Initiated Cancellation",
    paragraphs: [
      "If an assigned service provider cannot fulfil an accepted booking due to scheduling conflicts, operational issues, or unforeseen circumstances, the customer should be notified promptly.",
      "Customers affected by a provider-initiated cancellation may contact HireHaat support to request assistance with rescheduling or an eligible refund review.",
    ],
  },
  {
    id: "rescheduling-modification",
    number: "05",
    title: "Rescheduling and Modification",
    paragraphs: [
      "Customers who need to change an appointment date or time may request a modification prior to the scheduled service.",
      "All rescheduling requests are subject to service provider availability and confirmation.",
    ],
  },
  {
    id: "refund-eligibility",
    number: "06",
    title: "Refund Eligibility",
    paragraphs: [
      "Refunds are not automatic, and not all cancellations qualify for a refund. Eligibility depends on the booking status, payment status, cancellation circumstances, and applicable policy terms.",
      "Each refund request is evaluated based on verified booking and payment records.",
    ],
    notice:
      "Business Confirmation Required: Finalize exact refund eligibility criteria (full vs. partial vs. non-refundable scenarios) once online payment workflows are finalized.",
  },
  {
    id: "refund-processing",
    number: "07",
    title: "Refund Processing",
    paragraphs: [
      "Where a refund is approved, it is processed through the applicable payment method or payment provider used for the original transaction.",
      "Actual settlement times depend on the payment provider, issuing bank, or card network involved.",
    ],
    notice:
      "Business Confirmation Required: Specify verified refund settlement timelines and payment-provider disclosures once payment gateway integration is completed.",
  },
  {
    id: "failed-duplicate-payments",
    number: "08",
    title: "Failed and Duplicate Payments",
    paragraphs: [
      "If a payment amount is deducted without a confirmed booking, or if you notice a duplicate charge for the same booking, please contact HireHaat support promptly.",
      "Provide your registered email or phone number, booking reference (if generated), transaction date, and payment reference details so the team can investigate.",
    ],
  },
  {
    id: "no-show-policy",
    number: "09",
    title: "No-Show Policy",
    paragraphs: [
      "If either the customer or the service provider does not arrive or fulfil the agreed appointment at the scheduled time, the affected party should contact HireHaat support promptly.",
      "Support will review the reported no-show based on available booking and communication records.",
    ],
    notice:
      "Business Confirmation Required: Confirm whether any no-show fees or rebooking credits apply before enabling live bookings.",
  },
  {
    id: "disputes-complaints",
    number: "10",
    title: "Disputes and Complaints",
    paragraphs: [
      "If you have a concern regarding service quality, cancellation handling, or a refund decision, you may raise a complaint through HireHaat support.",
      "Please include your booking reference, service details, and any relevant payment information to help our team review your case fairly.",
    ],
  },
  {
    id: "exceptional-circumstances",
    number: "11",
    title: "Exceptional Circumstances",
    paragraphs: [
      "Unavoidable disruptions—such as severe weather, local emergencies, or verified safety concerns—may require individual case-by-case review.",
      "HireHaat may request supporting details when evaluating cancellation or refund requests arising from exceptional circumstances.",
    ],
  },
  {
    id: "contact-support",
    number: "12",
    title: "Contact and Support",
    paragraphs: [
      "For any cancellation, rescheduling, payment, or refund enquiries, please reach out through our official Contact Us page (/contact).",
    ],
    notice:
      "Business Confirmation Required: Add verified support email, grievance officer details, and support operating hours once finalized.",
  },
];

export const REFUND_FAQS = [
  {
    id: "faq-1",
    question: "Are all booking cancellations eligible for an automatic refund?",
    answer:
      "No. Refunds are not automatic, and eligibility depends on the booking status, payment status, cancellation timing, and applicable policy rules.",
  },
  {
    id: "faq-2",
    question: "Can I reschedule my appointment instead of cancelling?",
    answer:
      "Yes, you can request a date or time change before the scheduled appointment, subject to the service provider's availability and confirmation.",
  },
  {
    id: "faq-3",
    question: "What should I do if money was deducted but my booking was not confirmed?",
    answer:
      "Contact HireHaat support via the Contact Us page with your registered contact details, transaction date, and payment reference so our team can investigate.",
  },
  {
    id: "faq-4",
    question: "What happens if a service provider cancels or does not show up?",
    answer:
      "Please report the cancellation or no-show to HireHaat support immediately so we can assist with rescheduling or review refund eligibility.",
  },
];
