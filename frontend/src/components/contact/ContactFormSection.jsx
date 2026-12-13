import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Handshake,
  Loader2,
  Mail,
  MessageSquare,
} from "lucide-react";
import apiClient, { extractApiErrorMessage } from "../../services/apiClient";
import { PHONE_REGEX, validateEmailAddress } from "../../utils/authValidation";

const ENQUIRY_TYPES = [
  "Customer Support",
  "Become a Service Partner",
  "General Enquiry",
  "Technical Support",
];

export default function ContactFormSection({
  enquiryType,
  onEnquiryTypeChange,
  sectionRef,
  isVisible,
}) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ type: "", text: "" });

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      errors.fullName = "Please enter your full name (at least 2 characters).";
    }

    const emailErr = validateEmailAddress(form.email);
    if (emailErr) errors.email = emailErr;

    if (form.phone.trim() && !PHONE_REGEX.test(form.phone.trim())) {
      errors.phone = "Enter a valid phone number (7–15 digits, optional +).";
    }

    if (!ENQUIRY_TYPES.includes(enquiryType)) {
      errors.enquiryType = "Please select an enquiry type.";
    }

    if (!form.subject.trim() || form.subject.trim().length < 3) {
      errors.subject = "Please enter a brief subject.";
    }

    if (!form.message.trim() || form.message.trim().length < 10) {
      errors.message = "Please enter a message (at least 10 characters).";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitStatus({ type: "", text: "" });
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const response = await apiClient.post("/contact", {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || undefined,
        enquiryType,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });

      setSubmitStatus({
        type: "success",
        text:
          response.data?.message ||
          "Your enquiry has been submitted successfully.",
      });
      setForm({
        fullName: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      const status = error?.response?.status;
      if (status === 404) {
        setSubmitStatus({
          type: "error",
          text: "Direct contact form submission is not yet configured on the backend (/api/contact). Please use the verified Customer, Partner, or Password Recovery portals in the left panel.",
        });
      } else {
        setSubmitStatus({
          type: "error",
          text: extractApiErrorMessage(
            error,
            "Unable to submit your enquiry right now. Please try again later."
          ),
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contact-form-section"
      className="cu-form-section"
      aria-label="Contact Form"
    >
      <div
        ref={sectionRef}
        className={`cu-form-shell cu-reveal ${isVisible ? "is-visible" : ""}`}
      >
        {/* Left Dark Panel */}
        <div className="cu-left-panel">
          <div>
            <h2 className="cu-left-heading">
              We&apos;d Love to <span>Hear From You.</span>
            </h2>
            <p className="cu-left-desc">
              Every great connection starts with a conversation.
            </p>

            <div className="cu-left-icons" aria-hidden="true">
              <span className="cu-left-icon-badge">
                <Mail size={19} />
              </span>
              <span className="cu-left-icon-badge">
                <MessageSquare size={19} />
              </span>
              <span className="cu-left-icon-badge">
                <Handshake size={19} />
              </span>
            </div>
          </div>

          <div className="cu-verified-info">
            <div className="cu-info-item">
              <strong>Service Localities</strong>
              <p>Najafgarh, Dwarka, Janakpuri &amp; Rohini (New Delhi)</p>
            </div>

            <div className="cu-info-item">
              <strong>Official Contact Channels</strong>
              <p>
                Official support email and phone channels will appear here once
                configured on the backend.
              </p>
            </div>

            <div className="cu-info-item">
              <strong>Self-Service Portals</strong>
              <div className="cu-portal-links">
                <Link to="/login" className="cu-portal-chip">
                  Customer Login
                </Link>
                <Link to="/provider/register" className="cu-portal-chip">
                  Become a Partner
                </Link>
                <Link to="/forgot-password" className="cu-portal-chip">
                  Reset Password
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right White Form Panel */}
        <div className="cu-right-panel">
          {submitStatus.text && (
            <div
              className={`cu-banner ${submitStatus.type}`}
              role={submitStatus.type === "error" ? "alert" : "status"}
            >
              {submitStatus.type === "success" ? (
                <CheckCircle2 size={18} />
              ) : (
                <AlertCircle size={18} />
              )}
              <span>{submitStatus.text}</span>
            </div>
          )}

          <form className="cu-form" onSubmit={handleSubmit} noValidate>
            <div className="cu-form-row">
              <div className="cu-field" style={{ animationDelay: "40ms" }}>
                <label htmlFor="cu-name">Full Name</label>
                <input
                  id="cu-name"
                  type="text"
                  placeholder="Aarav Sharma"
                  className={fieldErrors.fullName ? "has-error" : ""}
                  value={form.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  disabled={isSubmitting}
                  required
                />
                {fieldErrors.fullName && (
                  <p className="cu-field-err" role="alert">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>

              <div className="cu-field" style={{ animationDelay: "90ms" }}>
                <label htmlFor="cu-email">Email Address</label>
                <input
                  id="cu-email"
                  type="email"
                  placeholder="you@example.com"
                  className={fieldErrors.email ? "has-error" : ""}
                  value={form.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  disabled={isSubmitting}
                  required
                />
                {fieldErrors.email && (
                  <p className="cu-field-err" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="cu-form-row">
              <div className="cu-field" style={{ animationDelay: "140ms" }}>
                <label htmlFor="cu-phone">Phone Number (Optional)</label>
                <input
                  id="cu-phone"
                  type="tel"
                  placeholder="+919876543210"
                  className={fieldErrors.phone ? "has-error" : ""}
                  value={form.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  disabled={isSubmitting}
                />
                {fieldErrors.phone && (
                  <p className="cu-field-err" role="alert">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              <div className="cu-field" style={{ animationDelay: "190ms" }}>
                <label htmlFor="cu-enquiry-type">Enquiry Type</label>
                <select
                  id="cu-enquiry-type"
                  className={fieldErrors.enquiryType ? "has-error" : ""}
                  value={enquiryType}
                  onChange={(e) => onEnquiryTypeChange(e.target.value)}
                  disabled={isSubmitting}
                >
                  {ENQUIRY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {fieldErrors.enquiryType && (
                  <p className="cu-field-err" role="alert">
                    {fieldErrors.enquiryType}
                  </p>
                )}
              </div>
            </div>

            <div className="cu-field" style={{ animationDelay: "240ms" }}>
              <label htmlFor="cu-subject">Subject</label>
              <input
                id="cu-subject"
                type="text"
                placeholder="How can we help?"
                className={fieldErrors.subject ? "has-error" : ""}
                value={form.subject}
                onChange={(e) => handleChange("subject", e.target.value)}
                disabled={isSubmitting}
                required
              />
              {fieldErrors.subject && (
                <p className="cu-field-err" role="alert">
                  {fieldErrors.subject}
                </p>
              )}
            </div>

            <div className="cu-field" style={{ animationDelay: "290ms" }}>
              <label htmlFor="cu-message">Message</label>
              <textarea
                id="cu-message"
                rows={4}
                placeholder="Share details about your question or enquiry..."
                className={fieldErrors.message ? "has-error" : ""}
                value={form.message}
                onChange={(e) => handleChange("message", e.target.value)}
                disabled={isSubmitting}
                required
              />
              {fieldErrors.message && (
                <p className="cu-field-err" role="alert">
                  {fieldErrors.message}
                </p>
              )}
            </div>

            <button type="submit" className="cu-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="auth-spin" />
                  <span>Sending Message...</span>
                </>
              ) : (
                <>
                  <span>Send Message</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
