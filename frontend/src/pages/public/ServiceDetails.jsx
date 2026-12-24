import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import ServiceDetailsHero from "../../components/service-details/ServiceDetailsHero";
import ServiceIntroSplit from "../../components/service-details/ServiceIntroSplit";
import ServiceIncludedCards from "../../components/service-details/ServiceIncludedCards";
import ServiceJourneySection from "../../components/service-details/ServiceJourneySection";
import ServiceFaqAccordion from "../../components/service-details/ServiceFaqAccordion";
import RelatedServicesCarousel from "../../components/service-details/RelatedServicesCarousel";
import ServiceFinalCta from "../../components/service-details/ServiceFinalCta";
import BookingCheckoutModal from "../../components/service-details/BookingCheckoutModal";
import {
  buildServiceDetails,
  getServiceBySlug,
} from "../../data/serviceDetailsData";
import { fetchPublicServiceBySlug, resolveCatalogueImageUrl } from "../../services/catalogueService";
import { createCustomerBooking } from "../../services/bookingService";
import {
  createPaymentOrder,
  selectCodPayment,
  verifyRazorpayPayment,
} from "../../services/paymentService";
import { loadRazorpayScript } from "../../utils/loadRazorpay";
import { fetchCustomerAddresses } from "../../services/customerService";
import { useAuth } from "../../context/AuthContext";
import { extractApiErrorMessage } from "../../services/apiClient";
import "./ServiceDetails.css";

const LOCALITIES = [
  "Najafgarh, New Delhi",
  "Dwarka, New Delhi",
  "Janakpuri, New Delhi",
  "Rohini, New Delhi",
];

function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, visible];
}

const PENDING_BOOKING_KEY = "hh_pending_booking";

function readPendingBookingDraft(slug) {
  try {
    const raw = sessionStorage.getItem(PENDING_BOOKING_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw);
    if (!draft || draft.slug !== slug) return null;
    return draft;
  } catch {
    return null;
  }
}

function ServiceDetailsContent({ service, relatedServices, offerings = [] }) {
  const details = buildServiceDetails(service, relatedServices);
  const navigate = useNavigate();
  const { isAuthenticated, isCustomer } = useAuth();

  const [initialDraft] = useState(() =>
    isAuthenticated && isCustomer ? readPendingBookingDraft(service.slug) : null
  );

  const [bookingOffering, setBookingOffering] = useState(() => {
    if (initialDraft?.offeringId) {
      const matched = offerings.find(
        (o) => String(o._id) === String(initialDraft.offeringId)
      );
      if (matched) return matched;
    }
    return offerings[0] || null;
  });
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(
    () => initialDraft?.selectedAddressId || ""
  );
  const [inlineAddress, setInlineAddress] = useState(() => ({
    houseNumber: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
    landmark: "",
    ...(initialDraft?.inlineAddress && typeof initialDraft.inlineAddress === "object"
      ? initialDraft.inlineAddress
      : {}),
  }));
  const [selectedVariants, setSelectedVariants] = useState(() =>
    Array.isArray(initialDraft?.selectedVariants) ? initialDraft.selectedVariants : []
  );
  const [scheduledDate, setScheduledDate] = useState(
    () => initialDraft?.scheduledDate || ""
  );
  const [scheduledTime, setScheduledTime] = useState(
    () => initialDraft?.scheduledTime || "10:00"
  );
  const [customerNotes, setCustomerNotes] = useState(() =>
    typeof initialDraft?.customerNotes === "string" ? initialDraft.customerNotes : ""
  );
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentResult, setPaymentResult] = useState(null);

  useEffect(() => {
    if (!bookingOffering) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [bookingOffering]);

  const handleRazorpayCheckout = async () => {
    if (!bookingSuccess?._id) return;
    setPaymentBusy(true);
    setPaymentError("");
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setPaymentError("Unable to load Razorpay Checkout. Please try again.");
        return;
      }
      const order = await createPaymentOrder(bookingSuccess._id);
      const rzp = new window.Razorpay({
        key: order.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amountPaise,
        currency: order.currency || "INR",
        name: "HireHaat",
        description: `Booking ${order.bookingCode}`,
        order_id: order.orderId,
        handler: async (response) => {
          try {
            await verifyRazorpayPayment({
              bookingId: bookingSuccess._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setPaymentResult({ method: "Razorpay", status: "Paid" });
          } catch (err) {
            setPaymentError(extractApiErrorMessage(err, "Payment verification failed."));
          }
        },
        modal: {
          ondismiss: () => setPaymentBusy(false),
        },
        theme: { color: "#facc15" },
      });
      rzp.on("payment.failed", (resp) => {
        setPaymentError(resp?.error?.description || "Payment failed. You can retry payment.");
      });
      rzp.open();
    } catch (err) {
      setPaymentError(extractApiErrorMessage(err, "Unable to initiate Razorpay payment."));
    } finally {
      setPaymentBusy(false);
    }
  };

  const handleCodSelection = async () => {
    if (!bookingSuccess?._id) return;
    setPaymentBusy(true);
    setPaymentError("");
    try {
      await selectCodPayment(bookingSuccess._id);
      setPaymentResult({ method: "Cash on Delivery (COD)", status: "Pending Collection" });
    } catch (err) {
      setPaymentError(extractApiErrorMessage(err, "Unable to select Cash on Delivery."));
    } finally {
      setPaymentBusy(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !isCustomer) return;
    let active = true;
    fetchCustomerAddresses()
      .then((list) => {
        if (!active) return;
        const arr = Array.isArray(list) ? list : [];
        setSavedAddresses(arr);
        const def = arr.find((a) => a.isDefault) || arr[0];
        setSelectedAddressId(def?._id || "");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, isCustomer]);

  const activeOffering = bookingOffering || offerings[0] || null;

  const redirectToCustomerLogin = (offering = activeOffering) => {
    try {
      sessionStorage.setItem(
        PENDING_BOOKING_KEY,
        JSON.stringify({
          slug: service.slug,
          offeringId: offering?._id || "",
          selectedVariants,
          scheduledDate,
          scheduledTime,
          selectedAddressId,
          inlineAddress,
          customerNotes,
        })
      );
    } catch {
      // Ignore storage errors (private mode / quota)
    }
    navigate("/login", {
      state: { from: `/services/${service.slug}` },
    });
  };

  useEffect(() => {
    if (!initialDraft) return;
    try {
      sessionStorage.removeItem(PENDING_BOOKING_KEY);
    } catch {
      // ignore
    }
  }, [initialDraft]);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      redirectToCustomerLogin(activeOffering);
      return;
    }
    if (!isCustomer) {
      setBookingError("Only customer accounts can book services.");
      return;
    }
    if (!activeOffering || bookingBusy) return;
    setBookingBusy(true);
    setBookingError("");
    try {
      const payload = {
        providerServiceId: activeOffering._id,
        selectedVariants,
        scheduledDate,
        scheduledTime,
        customerNotes,
        ...(selectedAddressId
          ? { addressId: selectedAddressId }
          : { serviceAddress: inlineAddress }),
      };
      const res = await createCustomerBooking(payload);
      setBookingSuccess(res?.data || { bookingCode: "Confirmed" });
    } catch (error) {
      setBookingError(extractApiErrorMessage(error, "Unable to create booking."));
    } finally {
      setBookingBusy(false);
    }
  };

  const [introRef, introVisible] = useReveal();
  const [incRef, incVisible] = useReveal();
  const [faqRef, faqVisible] = useReveal();
  const [relRef, relVisible] = useReveal();
  const [ctaRef, ctaVisible] = useReveal();

  const handleExploreClick = useCallback(() => {
    document
      .getElementById("service-overview")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <>
      <ServiceDetailsHero
        service={service}
        heroTitleParts={details.heroTitleParts}
        heroSubtitle={details.heroSubtitle}
        onExploreClick={handleExploreClick}
      />

      <ServiceIntroSplit
        service={service}
        introHeading={details.introHeading}
        introDescription={details.introDescription}
        sectionRef={introRef}
        isVisible={introVisible}
      />

      <ServiceIncludedCards
        items={details.includedItems}
        sectionRef={incRef}
        isVisible={incVisible}
      />

      <section
        id="booking-workspace"
        aria-label="Pricing and Approved Providers"
        style={{
          padding: "48px 24px",
          background: "#f5f3ee",
          borderTop: "1px solid #ebe7de",
          borderBottom: "1px solid #ebe7de",
        }}
      >
        <div style={{ maxWidth: 1140, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e4e4e7",
              borderRadius: 16,
              padding: 22,
            }}
          >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <span className="sd-kicker">Standard HireHaat Pricing</span>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap", marginTop: 10 }}>
                    {service.basePrice != null && (
                      <strong style={{ fontSize: 26, fontWeight: 800, color: "#111111" }}>
                        ₹{Number(service.basePrice).toLocaleString("en-IN")}
                      </strong>
                    )}
                    <span style={{ fontSize: 13.5, color: "#52525b" }}>
                      {service.pricingType === "quotation" ? "Quotation-based" : "Fixed standard rate"}
                      {service.estimatedDuration ? ` • Est. ${service.estimatedDuration}` : ""}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="sd-btn-yellow"
                  onClick={() => {
                    if (!isAuthenticated) {
                      redirectToCustomerLogin(offerings[0]);
                      return;
                    }
                    if (!isCustomer) {
                      setBookingError("Only customer accounts can book services.");
                      return;
                    }
                    if (offerings.length > 0) {
                      setBookingOffering(offerings[0]);
                      setBookingError("");
                      setBookingSuccess(null);
                    }
                  }}
                  disabled={offerings.length === 0}
                >
                  {offerings.length > 0 ? "Book Now" : "No Providers Available"}
                </button>
              </div>
              {Array.isArray(service.variantPrices) && service.variantPrices.length > 0 && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                  {service.variantPrices.map((vp) => (
                    <span
                      key={vp.variantName}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 999,
                        background: "#fef9c3",
                        border: "1px solid #fde047",
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#111111",
                      }}
                    >
                      {vp.variantName}: ₹{Number(vp.price).toLocaleString("en-IN")}
                    </span>
                  ))}
                </div>
              )}
          </div>

          {offerings.length === 0 && (
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e4e4e7",
                borderRadius: 16,
                padding: 20,
                fontSize: 14,
                color: "#52525b",
              }}
            >
              No approved service providers are currently available for this service. Please check back later or browse other services.
            </div>
          )}

          {offerings.length > 0 && (
            <div>
              <span className="sd-kicker">Approved Service Providers</span>
              <h2 style={{ margin: "8px 0 14px", fontSize: 22, fontWeight: 800, color: "#111111" }}>
                Verified Professionals Offering {service.name}
              </h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))",
                  gap: 16,
                }}
              >
                {offerings.map((off) => (
                  <article
                    key={off._id}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e4e4e7",
                      borderRadius: 14,
                      padding: 16,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    {off.image && (
                      <img
                        src={resolveCatalogueImageUrl(off.image)}
                        alt={off.provider?.businessName || service.name}
                        style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 10 }}
                      />
                    )}
                    <strong style={{ fontSize: 16, color: "#111111" }}>
                      {off.provider?.businessName || off.provider?.user?.fullName}
                    </strong>
                    <span style={{ fontSize: 12.5, color: "#71717a" }}>
                      {off.provider?.experienceYears ?? 0} yrs experience
                      {Array.isArray(off.provider?.serviceAreas) && off.provider.serviceAreas.length > 0
                        ? ` • ${off.provider.serviceAreas.slice(0, 2).join(", ")}`
                        : ""}
                    </span>
                    {off.description && (
                      <p style={{ margin: 0, fontSize: 13.5, color: "#3f3f46", lineHeight: 1.5 }}>
                        {off.description}
                      </p>
                    )}
                    {Array.isArray(off.selectedVariants) && off.selectedVariants.length > 0 && (
                      <div style={{ fontSize: 12, color: "#854d0e", fontWeight: 600 }}>
                        Options: {off.selectedVariants.join(", ")}
                      </div>
                    )}
                    <button
                      type="button"
                      className="sd-btn-yellow"
                      style={{ marginTop: "auto", width: "100%", justifyContent: "center" }}
                      onClick={() => {
                        if (!isAuthenticated) {
                          redirectToCustomerLogin(off);
                          return;
                        }
                        if (!isCustomer) {
                          setBookingError("Only customer accounts can book services.");
                          return;
                        }
                        setBookingOffering(off);
                        setBookingError("");
                        setBookingSuccess(null);
                      }}
                    >
                      Book Service
                    </button>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <ServiceJourneySection />

      <ServiceFaqAccordion
        serviceName={service.name}
        faqs={details.faqs}
        sectionRef={faqRef}
        isVisible={faqVisible}
      />

      <RelatedServicesCarousel
        services={details.relatedServices}
        sectionRef={relRef}
        isVisible={relVisible}
      />

      <ServiceFinalCta sectionRef={ctaRef} isVisible={ctaVisible} />

      <BookingCheckoutModal
        service={service}
        serviceImage={details.heroImage}
        bookingOffering={bookingOffering}
        selectedVariants={selectedVariants}
        setSelectedVariants={setSelectedVariants}
        scheduledDate={scheduledDate}
        setScheduledDate={setScheduledDate}
        scheduledTime={scheduledTime}
        setScheduledTime={setScheduledTime}
        savedAddresses={savedAddresses}
        selectedAddressId={selectedAddressId}
        setSelectedAddressId={setSelectedAddressId}
        inlineAddress={inlineAddress}
        setInlineAddress={setInlineAddress}
        customerNotes={customerNotes}
        setCustomerNotes={setCustomerNotes}
        bookingBusy={bookingBusy}
        bookingError={bookingError}
        bookingSuccess={bookingSuccess}
        paymentBusy={paymentBusy}
        paymentError={paymentError}
        paymentResult={paymentResult}
        onSubmitBooking={handleBookingSubmit}
        onRazorpayCheckout={handleRazorpayCheckout}
        onCodSelection={handleCodSelection}
        onClose={() => {
          setBookingOffering(null);
          setBookingSuccess(null);
          setPaymentResult(null);
          setPaymentError("");
        }}
        onViewBookings={() => navigate("/customer/dashboard")}
      />
    </>
  );
}

function ServiceDetailsView({ slug }) {
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [relatedServices, setRelatedServices] = useState(null);
  const [offerings, setOfferings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocality, setSelectedLocality] = useState(() => {
    try {
      return (
        window.localStorage.getItem("hirehaat_confirmed_location") ||
        "Najafgarh, New Delhi"
      );
    } catch {
      return "Najafgarh, New Delhi";
    }
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [slug]);

  useEffect(() => {
    let active = true;

    fetchPublicServiceBySlug(slug)
      .then((data) => {
        if (!active) return;
        setService(data.service || null);
        setRelatedServices(data.relatedServices || []);
        setOfferings(Array.isArray(data.offerings) ? data.offerings : []);
      })
      .catch((error) => {
        if (!active) return;
        if (error?.response?.status === 404) {
          setService(null);
          setRelatedServices([]);
        } else {
          // Only fall back to bundled static data if backend is unreachable
          setService(getServiceBySlug(slug));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="sd-page">
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedLocality={selectedLocality}
        setSelectedLocality={setSelectedLocality}
        localities={LOCALITIES}
        onLoginClick={() => navigate("/login")}
        onBecomeProClick={() => navigate("/provider/register")}
      />

      <main>
        {service ? (
          <ServiceDetailsContent
            service={service}
            relatedServices={relatedServices}
            offerings={offerings}
          />
        ) : loading ? (
          <section className="sd-not-found" aria-label="Loading Service">
            <span className="sd-kicker">HireHaat Catalogue</span>
            <h1 style={{ margin: "12px 0 8px", fontSize: 24, fontWeight: 800 }}>
              Loading service details...
            </h1>
          </section>
        ) : (
          <section className="sd-not-found" aria-label="Service Not Found">
            <span className="sd-kicker">Service Not Found</span>
            <h1 style={{ margin: "12px 0 8px", fontSize: 28, fontWeight: 800 }}>
              We couldn&apos;t find that service.
            </h1>
            <p style={{ margin: "0 0 22px", fontSize: 15, color: "#52525b" }}>
              The requested service link may be outdated or unavailable in our current
              catalogue.
            </p>
            <Link to="/services" className="sd-btn-yellow">
              Browse All Services
            </Link>
          </section>
        )}
      </main>

      <Footer
        onNavigateSection={() => navigate("/")}
        onOpenCustomerPortal={() => navigate("/login")}
        onOpenProviderPortal={() => navigate("/provider/login")}
      />
    </div>
  );
}

export default function ServiceDetails() {
  const { slug } = useParams();
  return <ServiceDetailsView key={slug || "not-found"} slug={slug} />;
}
