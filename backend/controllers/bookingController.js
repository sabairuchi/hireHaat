import crypto from "crypto";
import mongoose from "mongoose";
import Booking, {
  ACTIVE_SLOT_STATUSES,
  BOOKING_STATUSES,
} from "../models/booking.js";
import Provider from "../models/provider.js";
import ProviderService from "../models/providerService.js";
import User from "../models/user.js";
import { createNotification } from "../utils/notifications.js";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const PENDING_EXPIRY_MINUTES = 30;

function generateBookingCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `BK-${datePart}-${randPart}`;
}

export function parseDurationMinutes(estimatedDuration = "") {
  const str = String(estimatedDuration || "").toLowerCase();
  const matches = [...str.matchAll(/(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
  if (matches.length === 0) return 60;
  const maxVal = Math.max(...matches);
  const mins = str.includes("hr") || str.includes("hour") ? maxVal * 60 : maxVal;
  if (!Number.isFinite(mins) || mins < 15) return 60;
  return Math.min(Math.round(mins), 480);
}

export function buildPriceSnapshot(serviceDoc, selectedVariants = []) {
  if (serviceDoc.pricingType === "quotation") {
    return {
      pricingType: "quotation",
      basePricePaise: null,
      variantTotalPaise: 0,
      totalAmountPaise: null,
      currency: "INR",
    };
  }

  const basePricePaise =
    serviceDoc.basePrice !== null && serviceDoc.basePrice !== undefined
      ? Math.round(Number(serviceDoc.basePrice) * 100)
      : null;

  const variantPriceMap = new Map(
    (serviceDoc.variantPrices || []).map((vp) => [
      String(vp.variantName).toLowerCase(),
      Math.round(Number(vp.price) * 100),
    ])
  );

  let variantTotalPaise = 0;
  for (const v of selectedVariants) {
    const vp = variantPriceMap.get(String(v).toLowerCase());
    if (vp !== undefined) variantTotalPaise += vp;
  }

  const totalAmountPaise =
    basePricePaise !== null || variantTotalPaise > 0
      ? (basePricePaise || 0) + variantTotalPaise
      : null;

  return {
    pricingType: "fixed",
    basePricePaise,
    variantTotalPaise,
    totalAmountPaise,
    currency: "INR",
  };
}

function buildOverlapFilter(providerId, slotStart, slotEnd, excludeBookingId = null) {
  const now = new Date();
  const filter = {
    provider: providerId,
    slotStart: { $lt: slotEnd },
    slotEnd: { $gt: slotStart },
    $or: [
      { status: { $in: ACTIVE_SLOT_STATUSES.filter((s) => s !== "pending") } },
      { status: "pending", pendingExpiresAt: { $gt: now } },
    ],
  };
  if (excludeBookingId) {
    filter._id = { $ne: excludeBookingId };
  }
  return filter;
}

async function runWithOptionalTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    // Fallback if standalone MongoDB does not support multi-document transactions
    if (
      String(err?.message || "").includes("Transaction numbers are only allowed on a replica set")
    ) {
      return await work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

/* ============================================================================
 * CUSTOMER BOOKING ENDPOINTS
 * ============================================================================ */

export const createBooking = async (req, res) => {
  try {
    const {
      providerServiceId,
      selectedVariants = [],
      addressId,
      serviceAddress,
      scheduledDate,
      scheduledTime,
      customerNotes = "",
    } = req.body ?? {};

    if (!OBJECT_ID_REGEX.test(String(providerServiceId ?? ""))) {
      return res.status(400).json({ success: false, message: "Select a valid provider offering." });
    }
    if (!DATE_REGEX.test(String(scheduledDate ?? "")) || !TIME_REGEX.test(String(scheduledTime ?? ""))) {
      return res.status(400).json({ success: false, message: "Provide a valid booking date (YYYY-MM-DD) and time (HH:mm)." });
    }

    const slotStart = new Date(`${scheduledDate}T${scheduledTime}:00`);
    if (Number.isNaN(slotStart.getTime()) || slotStart <= new Date()) {
      return res.status(400).json({ success: false, message: "Booking date and time must be in the future." });
    }

    const offering = await ProviderService.findById(providerServiceId)
      .populate({
        path: "provider",
        populate: { path: "user", select: "accountStatus fullName" },
      })
      .populate("service")
      .populate("category")
      .lean();

    if (
      !offering ||
      offering.approvalStatus !== "approved" ||
      !offering.isActive ||
      !offering.service ||
      !offering.service.isActive ||
      !offering.category ||
      !offering.category.isActive
    ) {
      return res.status(400).json({ success: false, message: "This service offering is not available for booking." });
    }

    if (
      !offering.provider ||
      offering.provider.verificationStatus !== "approved" ||
      offering.provider.availabilityStatus !== "available" ||
      !offering.provider.user ||
      offering.provider.user.accountStatus !== "active"
    ) {
      return res.status(400).json({ success: false, message: "This provider is currently unavailable for bookings." });
    }

    // Validate selectedVariants against Service.variants AND ProviderService.selectedVariants
    const normalizedVariants = Array.isArray(selectedVariants)
      ? [...new Set(selectedVariants.map((v) => String(v).trim()).filter(Boolean))]
      : [];
    const serviceVariantSet = new Set((offering.service.variants || []).map((v) => v.toLowerCase()));
    const offeringVariantSet = new Set((offering.selectedVariants || []).map((v) => v.toLowerCase()));

    for (const v of normalizedVariants) {
      const lower = v.toLowerCase();
      if (!serviceVariantSet.has(lower)) {
        return res.status(400).json({ success: false, message: `Variant "${v}" is not supported by this service.` });
      }
      if (offeringVariantSet.size > 0 && !offeringVariantSet.has(lower)) {
        return res.status(400).json({ success: false, message: `Variant "${v}" is not offered by this provider.` });
      }
    }

    // Resolve and snapshot serviceAddress
    let resolvedAddress = null;
    if (addressId && OBJECT_ID_REGEX.test(String(addressId))) {
      const customerDoc = await User.findById(req.user._id).select("addresses").lean();
      const found = customerDoc?.addresses?.find((a) => String(a._id) === String(addressId));
      if (!found) {
        return res.status(404).json({ success: false, message: "Selected saved address not found." });
      }
      resolvedAddress = {
        label: found.label || "Home",
        houseNumber: found.houseNumber,
        street: found.street,
        city: found.city,
        state: found.state,
        pincode: found.pincode,
        landmark: found.landmark || "",
      };
    } else if (serviceAddress && typeof serviceAddress === "object") {
      const houseNumber = String(serviceAddress.houseNumber ?? "").trim();
      const street = String(serviceAddress.street ?? "").trim();
      const city = String(serviceAddress.city ?? "").trim();
      const state = String(serviceAddress.state ?? "").trim();
      const pincode = String(serviceAddress.pincode ?? "").trim();
      if (!houseNumber || !street || !city || !state || !PINCODE_REGEX.test(pincode)) {
        return res.status(400).json({ success: false, message: "Provide a complete service address with a valid 6-digit PIN code." });
      }
      resolvedAddress = {
        label: String(serviceAddress.label ?? "Home").trim() || "Home",
        houseNumber,
        street,
        city,
        state,
        pincode,
        landmark: String(serviceAddress.landmark ?? "").trim(),
      };
    } else {
      return res.status(400).json({ success: false, message: "Provide a saved addressId or serviceAddress." });
    }

    const durationMins = parseDurationMinutes(offering.service.estimatedDuration);
    const slotEnd = new Date(slotStart.getTime() + durationMins * 60 * 1000);
    const pendingExpiresAt = new Date(Date.now() + PENDING_EXPIRY_MINUTES * 60 * 1000);
    const priceSnapshot = buildPriceSnapshot(offering.service, normalizedVariants);

    const created = await runWithOptionalTransaction(async (session) => {
      const overlap = await Booking.findOne(
        buildOverlapFilter(offering.provider._id, slotStart, slotEnd)
      )
        .session(session)
        .lean();

      if (overlap) {
        const err = new Error("This provider already has a booking overlapping the selected time slot.");
        err.status = 409;
        throw err;
      }

      const [doc] = await Booking.create(
        [
          {
            bookingCode: generateBookingCode(),
            customer: req.user._id,
            provider: offering.provider._id,
            providerService: offering._id,
            service: offering.service._id,
            category: offering.category._id,
            selectedVariants: normalizedVariants,
            serviceAddress: resolvedAddress,
            scheduledDate,
            scheduledTime,
            slotStart,
            slotEnd,
            pendingExpiresAt,
            estimatedDuration: offering.service.estimatedDuration || `${durationMins} mins`,
            priceSnapshot,
            status: "pending",
            customerNotes: String(customerNotes ?? "").trim().slice(0, 500),
            statusHistory: [
              {
                status: "pending",
                changedBy: req.user._id,
                role: "customer",
                note: "Booking request created.",
              },
            ],
          },
        ],
        session ? { session } : undefined
      );
      return doc;
    });

    await createNotification({
      recipient: req.user._id,
      role: "customer",
      title: "Booking Request Submitted",
      message: `Your booking ${created.bookingCode} for ${offering.service.name} on ${scheduledDate} at ${scheduledTime} has been submitted.`,
      type: "booking_created",
      relatedBooking: created._id,
      link: "/customer/dashboard",
      dedupeKey: `booking_created:customer:${created._id}`,
    });
    if (offering.provider?.user) {
      await createNotification({
        recipient: offering.provider.user,
        role: "provider",
        title: "New Booking Assigned",
        message: `New booking ${created.bookingCode} for ${offering.service.name} on ${scheduledDate} at ${scheduledTime}.`,
        type: "booking_created",
        relatedBooking: created._id,
        link: "/provider/dashboard",
        dedupeKey: `booking_created:provider:${created._id}`,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Booking request submitted successfully.",
      data: created,
    });
  } catch (err) {
    if (err?.status === 409) {
      return res.status(409).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Unable to create booking." });
  }
};

export const listMyBookings = async (req, res) => {
  try {
    const status = String(req.query?.status ?? "").trim().toLowerCase();
    const filter = { customer: req.user._id };
    if (BOOKING_STATUSES.includes(status)) filter.status = status;

    const bookings = await Booking.find(filter)
      .populate("service", "name slug")
      .populate("category", "name slug")
      .populate({
        path: "provider",
        select: "businessName user",
        populate: { path: "user", select: "fullName" },
      })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, data: bookings });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load your bookings." });
  }
};

export const getMyBookingById = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid booking ID." });
  }
  try {
    const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id })
      .populate("service", "name slug")
      .populate("category", "name slug")
      .populate({
        path: "provider",
        select: "businessName experienceYears user",
        populate: { path: "user", select: "fullName" },
      })
      .lean();
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found." });
    return res.status(200).json({ success: true, data: booking });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve booking." });
  }
};

export const cancelMyBooking = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid booking ID." });
  }
  const reason = String(req.body?.reason ?? "").trim();
  if (reason.length < 3) {
    return res.status(400).json({ success: false, message: "Provide a cancellation reason (at least 3 characters)." });
  }
  try {
    const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found." });
    if (!["pending", "accepted", "confirmed"].includes(booking.status)) {
      return res.status(409).json({ success: false, message: `Cannot cancel a booking in "${booking.status}" status.` });
    }
    booking.status = "cancelled";
    booking.pendingExpiresAt = null;
    booking.cancellation = {
      cancelledBy: req.user._id,
      role: "customer",
      reason: reason.slice(0, 500),
      cancelledAt: new Date(),
    };
    booking.statusHistory.push({
      status: "cancelled",
      changedBy: req.user._id,
      role: "customer",
      note: reason.slice(0, 500),
    });
    await booking.save();

    await createNotification({
      recipient: req.user._id,
      role: "customer",
      title: "Booking Cancelled",
      message: `Booking ${booking.bookingCode} has been cancelled.`,
      type: "booking_cancelled",
      relatedBooking: booking._id,
      link: "/customer/dashboard",
      dedupeKey: `booking_cancelled:customer:${booking._id}`,
    });
    const cancelProvider = await Provider.findById(booking.provider).select("user").lean();
    if (cancelProvider?.user) {
      await createNotification({
        recipient: cancelProvider.user,
        role: "provider",
        title: "Booking Cancelled by Customer",
        message: `Booking ${booking.bookingCode} was cancelled by the customer.`,
        type: "booking_cancelled",
        relatedBooking: booking._id,
        link: "/provider/dashboard",
        dedupeKey: `booking_cancelled:provider:${booking._id}`,
      });
    }

    return res.status(200).json({ success: true, message: "Booking cancelled.", data: booking });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to cancel booking." });
  }
};

/* ============================================================================
 * PROVIDER BOOKING ENDPOINTS
 * ============================================================================ */

export const listProviderBookings = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("_id").lean();
    if (!provider) return res.status(404).json({ success: false, message: "Provider profile not found." });

    const status = String(req.query?.status ?? "").trim().toLowerCase();
    const filter = { provider: provider._id };
    if (BOOKING_STATUSES.includes(status)) filter.status = status;

    const bookings = await Booking.find(filter)
      .populate("customer", "fullName phone")
      .populate("service", "name slug")
      .populate("category", "name slug")
      .sort({ slotStart: 1 })
      .lean();

    return res.status(200).json({ success: true, data: bookings });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load provider bookings." });
  }
};

export const updateProviderBookingStatus = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid booking ID." });
  }
  const nextStatus = String(req.body?.status ?? "").trim().toLowerCase();
  const note = String(req.body?.note ?? "").trim().slice(0, 500);

  if (!["accepted", "rejected", "in_progress", "completed"].includes(nextStatus)) {
    return res.status(400).json({ success: false, message: "Unsupported provider status transition." });
  }

  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("_id").lean();
    if (!provider) return res.status(404).json({ success: false, message: "Provider profile not found." });

    const updated = await runWithOptionalTransaction(async (session) => {
      const booking = await Booking.findOne({ _id: req.params.id, provider: provider._id }).session(session);
      if (!booking) {
        const err = new Error("Booking not found.");
        err.status = 404;
        throw err;
      }

      const allowedFrom = {
        accepted: ["pending"],
        rejected: ["pending"],
        in_progress: ["accepted", "confirmed"],
        completed: ["in_progress"],
      }[nextStatus];

      if (!allowedFrom.includes(booking.status)) {
        const err = new Error(`Cannot transition from "${booking.status}" to "${nextStatus}".`);
        err.status = 409;
        throw err;
      }

      if (nextStatus === "rejected" && note.length < 3) {
        const err = new Error("Provide a rejection reason (at least 3 characters).");
        err.status = 400;
        throw err;
      }

      if (nextStatus === "accepted") {
        const overlap = await Booking.findOne(
          buildOverlapFilter(provider._id, booking.slotStart, booking.slotEnd, booking._id)
        )
          .session(session)
          .lean();
        if (overlap) {
          const err = new Error("Cannot accept: another active booking overlaps this time slot.");
          err.status = 409;
          throw err;
        }
        booking.pendingExpiresAt = null;
      }

      if (nextStatus === "rejected") {
        booking.pendingExpiresAt = null;
      }

      booking.status = nextStatus;
      if (note) booking.providerNotes = note;
      booking.statusHistory.push({
        status: nextStatus,
        changedBy: req.user._id,
        role: "provider",
        note,
      });

      await booking.save(session ? { session } : undefined);
      return booking;
    });

    await createNotification({
      recipient: updated.customer,
      role: "customer",
      title: `Booking ${nextStatus.replace("_", " ")}`,
      message: `Your booking ${updated.bookingCode} status was updated to ${nextStatus.replace("_", " ")}.`,
      type: "booking_status",
      relatedBooking: updated._id,
      link: "/customer/dashboard",
      dedupeKey: `booking_status:customer:${updated._id}:${nextStatus}:${updated.statusHistory.length}`,
    });

    return res.status(200).json({
      success: true,
      message: `Booking marked as ${nextStatus}.`,
      data: updated,
    });
  } catch (err) {
    if (err?.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    return res.status(500).json({ success: false, message: "Unable to update booking status." });
  }
};

/* ============================================================================
 * ADMIN BOOKING OVERSIGHT ENDPOINTS
 * ============================================================================ */

export const adminListBookings = async (req, res) => {
  try {
    const search = String(req.query?.search ?? "").trim();
    const status = String(req.query?.status ?? "").trim().toLowerCase();
    const rawPage = Number(req.query?.page ?? 1);
    const rawLimit = Number(req.query?.limit ?? 12);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), 100) : 12;

    const filter = {};
    if (BOOKING_STATUSES.includes(status)) filter.status = status;
    if (search) {
      filter.bookingCode = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    }

    const [items, totalFiltered, total, pending, confirmed, inProgress, completed, cancelled] =
      await Promise.all([
        Booking.find(filter)
          .populate("customer", "fullName email phone")
          .populate("service", "name slug")
          .populate({
            path: "provider",
            select: "businessName user",
            populate: { path: "user", select: "fullName" },
          })
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Booking.countDocuments(filter),
        Booking.countDocuments({}),
        Booking.countDocuments({ status: "pending" }),
        Booking.countDocuments({ status: "confirmed" }),
        Booking.countDocuments({ status: "in_progress" }),
        Booking.countDocuments({ status: "completed" }),
        Booking.countDocuments({ status: "cancelled" }),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        items,
        pagination: { page, limit, total: totalFiltered, totalPages: Math.max(1, Math.ceil(totalFiltered / limit)) },
        summary: { total, pending, confirmed, in_progress: inProgress, completed, cancelled },
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load bookings." });
  }
};

export const adminUpdateBookingStatus = async (req, res) => {
  if (!OBJECT_ID_REGEX.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid booking ID." });
  }
  const nextStatus = String(req.body?.status ?? "").trim().toLowerCase();
  const reason = String(req.body?.reason ?? "").trim().slice(0, 500);
  if (!["confirmed", "cancelled"].includes(nextStatus)) {
    return res.status(400).json({ success: false, message: "Admin can set status to confirmed or cancelled." });
  }

  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found." });

    if (nextStatus === "confirmed" && booking.status !== "accepted") {
      return res.status(409).json({ success: false, message: "Only accepted bookings can be confirmed." });
    }
    if (nextStatus === "cancelled" && ["completed", "cancelled", "rejected"].includes(booking.status)) {
      return res.status(409).json({ success: false, message: `Cannot cancel a booking in "${booking.status}" status.` });
    }

    booking.status = nextStatus;
    booking.pendingExpiresAt = null;
    if (nextStatus === "cancelled") {
      booking.cancellation = {
        cancelledBy: req.user._id,
        role: "admin",
        reason: reason || "Cancelled by administrator.",
        cancelledAt: new Date(),
      };
    }
    booking.statusHistory.push({
      status: nextStatus,
      changedBy: req.user._id,
      role: "admin",
      note: reason,
    });
    await booking.save();

    await createNotification({
      recipient: booking.customer,
      role: "customer",
      title: `Booking ${nextStatus.replace("_", " ")}`,
      message: `Booking ${booking.bookingCode} was updated to ${nextStatus.replace("_", " ")} by HireHaat admin.`,
      type: "booking_status",
      relatedBooking: booking._id,
      link: "/customer/dashboard",
      dedupeKey: `booking_status:admin:customer:${booking._id}:${nextStatus}:${booking.statusHistory.length}`,
    });
    const adminProvider = await Provider.findById(booking.provider).select("user").lean();
    if (adminProvider?.user) {
      await createNotification({
        recipient: adminProvider.user,
        role: "provider",
        title: `Booking ${nextStatus.replace("_", " ")}`,
        message: `Booking ${booking.bookingCode} was updated to ${nextStatus.replace("_", " ")} by HireHaat admin.`,
        type: "booking_status",
        relatedBooking: booking._id,
        link: "/provider/dashboard",
        dedupeKey: `booking_status:admin:provider:${booking._id}:${nextStatus}:${booking.statusHistory.length}`,
      });
    }

    return res.status(200).json({ success: true, message: `Booking marked as ${nextStatus}.`, data: booking });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to update booking." });
  }
};
