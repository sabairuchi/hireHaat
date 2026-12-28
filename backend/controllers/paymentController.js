import crypto from "crypto";
import mongoose from "mongoose";
import Booking from "../models/booking.js";
import Payment from "../models/payment.js";
import Provider from "../models/provider.js";
import {
  getRazorpayClient,
  getRazorpayKeyId,
  getRazorpayKeySecret,
  isRazorpayConfigured,
} from "../config/razorpay.js";
import { buildActiveCommissionSnapshot } from "./commissionController.js";
import { applyRefundToCommissionSnapshot } from "../utils/commission.js";
import { createNotification, notifyAdmins } from "../utils/notifications.js";

function timingSafeHexEqual(a, b) {
  if (!a || !b || typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyRazorpaySignature({ orderId, paymentId, signature, secret }) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return timingSafeHexEqual(expected, signature);
}

export function verifyWebhookSignature({ rawBody, signature, secret }) {
  if (!rawBody || !signature || !secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return timingSafeHexEqual(expected, signature);
}

// POST /api/payments/create-order (Customer)
export const createOrder = async (req, res) => {
  try {
    const { bookingId } = req.body || {};
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Valid bookingId is required." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (booking.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to pay for this booking." });
    }

    if (["cancelled", "rejected"].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot initiate payment for a ${booking.status} booking.`,
      });
    }

    if (booking.status === "pending" && booking.pendingExpiresAt && booking.pendingExpiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "This pending booking has expired. Please create a new booking.",
      });
    }

    if (booking.paymentStatus === "paid") {
      return res.status(400).json({ success: false, message: "This booking is already paid." });
    }

    if (booking.paymentMethod === "cod" || booking.paymentStatus === "pending_collection") {
      return res.status(400).json({
        success: false,
        message: "This booking is already set to Cash on Delivery (COD).",
      });
    }

    if (
      booking.priceSnapshot?.pricingType !== "fixed" ||
      !Number.isInteger(booking.priceSnapshot?.totalAmountPaise) ||
      booking.priceSnapshot.totalAmountPaise <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Online payment is only available for fixed-price bookings with a valid amount.",
      });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        message: "Payment gateway is not configured on the server.",
      });
    }

    const amountPaise = booking.priceSnapshot.totalAmountPaise;
    const currency = booking.priceSnapshot.currency || "INR";

    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency,
      receipt: booking.bookingCode,
      notes: {
        bookingId: booking._id.toString(),
        bookingCode: booking.bookingCode,
        customerId: req.user._id.toString(),
      },
    });

    const payment = await Payment.create({
      booking: booking._id,
      customer: booking.customer,
      provider: booking.provider,
      amountPaise,
      currency,
      razorpayOrderId: order.id,
      status: "created",
    });

    if (booking.paymentStatus === "unpaid" || booking.paymentStatus === "failed") {
      booking.paymentStatus = "pending";
    }
    booking.paymentMethod = "razorpay";
    await booking.save();

    return res.status(201).json({
      success: true,
      data: {
        orderId: order.id,
        amountPaise,
        currency,
        bookingCode: booking.bookingCode,
        paymentId: payment._id,
        keyId: getRazorpayKeyId(),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to create payment order.",
    });
  }
};

// POST /api/payments/verify (Customer)
export const verifyPayment = async (req, res) => {
  try {
    const {
      bookingId,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body || {};

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId) || !orderId || !paymentId || !signature) {
      return res.status(400).json({
        success: false,
        message: "bookingId, razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.",
      });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (booking.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to verify this payment." });
    }

    const payment = await Payment.findOne({ razorpayOrderId: orderId, booking: booking._id });
    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment order not found for this booking." });
    }

    if (payment.status === "captured") {
      return res.status(200).json({
        success: true,
        message: "Payment already verified.",
        data: { paymentStatus: booking.paymentStatus, bookingStatus: booking.status },
      });
    }

    const valid = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature,
      secret: getRazorpayKeySecret(),
    });

    if (!valid) {
      payment.status = "failed";
      payment.failureReason = "Invalid Razorpay payment signature.";
      await payment.save();

      if (booking.paymentStatus !== "paid") {
        booking.paymentStatus = "failed";
        await booking.save();
      }
      return res.status(400).json({ success: false, message: "Payment signature verification failed." });
    }

    payment.razorpayPaymentId = paymentId;
    payment.razorpaySignature = signature;
    payment.status = "captured";
    payment.failureReason = "";
    if (!payment.commissionSnapshot) {
      payment.commissionSnapshot = await buildActiveCommissionSnapshot(payment.amountPaise);
    }
    await payment.save();

    booking.paymentStatus = "paid";
    booking.paidAt = new Date();
    if (booking.status === "accepted") {
      booking.status = "confirmed";
      booking.statusHistory.push({
        status: "confirmed",
        changedBy: req.user._id,
        role: "customer",
        note: "Payment verified via Razorpay.",
      });
    }
    await booking.save();

    await createNotification({
      recipient: booking.customer,
      role: "customer",
      title: "Payment Successful",
      message: `Payment of ₹${(payment.amountPaise / 100).toFixed(2)} for booking ${booking.bookingCode} was verified.`,
      type: "payment_success",
      relatedBooking: booking._id,
      relatedPayment: payment._id,
      link: "/customer/dashboard",
      dedupeKey: `payment_success:customer:${payment._id}`,
    });
    const paidProvider = await Provider.findById(booking.provider).select("user").lean();
    if (paidProvider?.user) {
      await createNotification({
        recipient: paidProvider.user,
        role: "provider",
        title: "Payment Received",
        message: `Customer payment for booking ${booking.bookingCode} has been verified.`,
        type: "payment_success",
        relatedBooking: booking._id,
        relatedPayment: payment._id,
        link: "/provider/dashboard",
        dedupeKey: `payment_success:provider:${payment._id}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      data: {
        paymentId: payment._id,
        razorpayPaymentId: payment.razorpayPaymentId,
        paymentStatus: booking.paymentStatus,
        bookingStatus: booking.status,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to verify payment.",
    });
  }
};

// POST /api/payments/webhook (Raw body, signature-verified)
export const handleWebhook = async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const eventId = req.headers["x-razorpay-event-id"] || "";
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
      return res.status(503).json({ success: false, message: "Webhook secret not configured." });
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const isValid = verifyWebhookSignature({ rawBody, signature, secret });
    if (!isValid) {
      return res.status(400).json({ success: false, message: "Invalid webhook signature." });
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    const event = payload?.event;
    const paymentEntity = payload?.payload?.payment?.entity;
    const refundEntity = payload?.payload?.refund?.entity;

    if (event === "payment.captured" && paymentEntity?.order_id) {
      const payment = await Payment.findOne({ razorpayOrderId: paymentEntity.order_id });
      if (payment) {
        if (eventId && payment.webhookEvents.includes(eventId)) {
          return res.status(200).json({ success: true, duplicate: true });
        }
        payment.razorpayPaymentId = paymentEntity.id || payment.razorpayPaymentId;
        payment.status = "captured";
        payment.method = paymentEntity.method || payment.method;
        if (!payment.commissionSnapshot) {
          payment.commissionSnapshot = await buildActiveCommissionSnapshot(payment.amountPaise);
        }
        if (eventId) payment.webhookEvents.push(eventId);
        await payment.save();

        const booking = await Booking.findById(payment.booking);
        if (booking && booking.paymentStatus !== "paid") {
          booking.paymentStatus = "paid";
          booking.paidAt = new Date();
          if (booking.status === "accepted") {
            booking.status = "confirmed";
            booking.statusHistory.push({
              status: "confirmed",
              role: "system",
              note: "Payment captured via Razorpay webhook.",
            });
          }
          await booking.save();
          await createNotification({
            recipient: booking.customer,
            role: "customer",
            title: "Payment Successful",
            message: `Payment of ₹${(payment.amountPaise / 100).toFixed(2)} for booking ${booking.bookingCode} was captured.`,
            type: "payment_success",
            relatedBooking: booking._id,
            relatedPayment: payment._id,
            link: "/customer/dashboard",
            dedupeKey: `payment_success:customer:${payment._id}`,
          });
        }
      }
    } else if (event === "payment.failed" && paymentEntity?.order_id) {
      const payment = await Payment.findOne({ razorpayOrderId: paymentEntity.order_id });
      if (payment && payment.status !== "captured") {
        if (eventId && payment.webhookEvents.includes(eventId)) {
          return res.status(200).json({ success: true, duplicate: true });
        }
        payment.status = "failed";
        payment.failureReason = paymentEntity.error_description || "Payment failed.";
        if (eventId) payment.webhookEvents.push(eventId);
        await payment.save();

        const booking = await Booking.findById(payment.booking);
        if (booking && booking.paymentStatus !== "paid") {
          booking.paymentStatus = "failed";
          await booking.save();
          await createNotification({
            recipient: booking.customer,
            role: "customer",
            title: "Payment Failed",
            message: `Payment failed for booking ${booking.bookingCode}. You can retry from My Bookings.`,
            type: "payment_failed",
            relatedBooking: booking._id,
            relatedPayment: payment._id,
            link: "/customer/dashboard",
            dedupeKey: `payment_failed:customer:${payment._id}:${eventId || paymentEntity.id || "fail"}`,
          });
          await notifyAdmins({
            title: "Payment Failed Alert",
            message: `Razorpay payment failed for booking ${booking.bookingCode}.`,
            type: "admin_alert",
            relatedBooking: booking._id,
            relatedPayment: payment._id,
            link: "/admin/payments",
            dedupeKeyPrefix: `payment_failed:admin:${payment._id}:${eventId || paymentEntity.id || "fail"}`,
          });
        }
      }
    } else if (event === "refund.processed" && refundEntity?.payment_id) {
      const payment = await Payment.findOne({ razorpayPaymentId: refundEntity.payment_id });
      if (payment) {
        if (eventId && payment.webhookEvents.includes(eventId)) {
          return res.status(200).json({ success: true, duplicate: true });
        }
        payment.status = "refunded";
        payment.refund = {
          ...payment.refund,
          razorpayRefundId: refundEntity.id || payment.refund?.razorpayRefundId,
          amountPaise: refundEntity.amount || payment.refund?.amountPaise || payment.amountPaise,
          status: "processed",
          refundedAt: new Date(),
        };
        if (payment.commissionSnapshot) {
          payment.commissionSnapshot = applyRefundToCommissionSnapshot({
            snapshot: payment.commissionSnapshot,
            totalRefundedPaise: payment.refund.amountPaise,
          });
        }
        if (eventId) payment.webhookEvents.push(eventId);
        await payment.save();

        await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: "refunded" });
        await createNotification({
          recipient: payment.customer,
          role: "customer",
          title: "Refund Completed",
          message: `Refund of ₹${((payment.refund?.amountPaise || payment.amountPaise) / 100).toFixed(2)} has been processed.`,
          type: "refund_completed",
          relatedBooking: payment.booking,
          relatedPayment: payment._id,
          link: "/customer/dashboard",
          dedupeKey: `refund_completed:customer:${payment._id}:${payment.refund?.razorpayRefundId || "full"}`,
        });
      }
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ success: false, message: error?.message || "Webhook error." });
  }
};

// GET /api/payments/my (Customer)
export const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ customer: req.user._id })
      .populate("booking", "bookingCode scheduledDate scheduledTime status paymentStatus")
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ success: true, data: payments });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load payments." });
  }
};

// POST /api/payments/cod (Customer)
export const selectCodPayment = async (req, res) => {
  try {
    const { bookingId } = req.body || {};
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Valid bookingId is required." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (booking.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to update payment for this booking." });
    }

    if (["cancelled", "rejected"].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot select COD for a ${booking.status} booking.`,
      });
    }

    if (booking.paymentStatus === "paid") {
      return res.status(400).json({ success: false, message: "This booking is already paid." });
    }

    if (booking.paymentMethod === "cod" && booking.paymentStatus === "pending_collection") {
      return res.status(400).json({ success: false, message: "COD is already selected for this booking." });
    }

    const existingCaptured = await Payment.findOne({ booking: booking._id, status: "captured" });
    if (existingCaptured) {
      return res.status(400).json({ success: false, message: "This booking already has a completed payment." });
    }

    if (
      booking.priceSnapshot?.pricingType !== "fixed" ||
      !Number.isInteger(booking.priceSnapshot?.totalAmountPaise) ||
      booking.priceSnapshot.totalAmountPaise <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "COD is only available for fixed-price bookings with a confirmed payable amount.",
      });
    }

    const payment = await Payment.create({
      booking: booking._id,
      customer: booking.customer,
      provider: booking.provider,
      amountPaise: booking.priceSnapshot.totalAmountPaise,
      currency: booking.priceSnapshot.currency || "INR",
      paymentMethod: "cod",
      status: "pending_collection",
    });

    booking.paymentMethod = "cod";
    booking.paymentStatus = "pending_collection";
    await booking.save();

    await createNotification({
      recipient: booking.customer,
      role: "customer",
      title: "Cash on Delivery Selected",
      message: `Booking ${booking.bookingCode} is set to Cash on Delivery (₹${(payment.amountPaise / 100).toFixed(2)}).`,
      type: "cod_selected",
      relatedBooking: booking._id,
      relatedPayment: payment._id,
      link: "/customer/dashboard",
      dedupeKey: `cod_selected:customer:${payment._id}`,
    });
    const codProvider = await Provider.findById(booking.provider).select("user").lean();
    if (codProvider?.user) {
      await createNotification({
        recipient: codProvider.user,
        role: "provider",
        title: "COD Booking Confirmed",
        message: `Booking ${booking.bookingCode} is Cash on Delivery (₹${(payment.amountPaise / 100).toFixed(2)} due after completion).`,
        type: "cod_selected",
        relatedBooking: booking._id,
        relatedPayment: payment._id,
        link: "/provider/dashboard",
        dedupeKey: `cod_selected:provider:${payment._id}`,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Cash on Delivery selected. Pay the service provider after service completion.",
      data: payment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to select Cash on Delivery.",
    });
  }
};

// POST /api/payments/provider/cod/:bookingId/confirm (Provider)
export const confirmCodCollection = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { note } = req.body || {};
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Valid bookingId is required." });
    }

    const provider = await Provider.findOne({ user: req.user._id }).select("_id");
    if (!provider) {
      return res.status(403).json({ success: false, message: "Provider profile not found." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (booking.provider.toString() !== provider._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to confirm collection for this booking." });
    }

    if (booking.paymentMethod !== "cod") {
      return res.status(400).json({ success: false, message: "This booking is not a Cash on Delivery booking." });
    }

    if (booking.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Cash collection can only be confirmed after the service is marked completed.",
      });
    }

    if (booking.paymentStatus === "paid") {
      return res.status(400).json({ success: false, message: "Cash collection has already been confirmed." });
    }

    const payment = await Payment.findOne({
      booking: booking._id,
      paymentMethod: "cod",
      status: "pending_collection",
    });

    if (!payment) {
      return res.status(404).json({ success: false, message: "Pending COD payment record not found." });
    }

    payment.status = "captured";
    payment.codCollection = {
      collectedByProvider: provider._id,
      collectedByUser: req.user._id,
      collectedAt: new Date(),
      note: String(note || "").trim().slice(0, 500),
    };
    if (!payment.commissionSnapshot) {
      payment.commissionSnapshot = await buildActiveCommissionSnapshot(payment.amountPaise);
    }
    await payment.save();

    booking.paymentStatus = "paid";
    booking.paidAt = payment.codCollection.collectedAt;
    await booking.save();

    await createNotification({
      recipient: booking.customer,
      role: "customer",
      title: "Cash Payment Confirmed",
      message: `Cash payment of ₹${(payment.amountPaise / 100).toFixed(2)} for booking ${booking.bookingCode} was confirmed by the provider.`,
      type: "cod_collected",
      relatedBooking: booking._id,
      relatedPayment: payment._id,
      link: "/customer/dashboard",
      dedupeKey: `cod_collected:customer:${payment._id}`,
    });

    return res.status(200).json({
      success: true,
      message: "Cash collection confirmed successfully.",
      data: payment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to confirm cash collection.",
    });
  }
};

// GET /api/payments/admin (Admin)
export const getAdminPayments = async (req, res) => {
  try {
    const { status, paymentMethod, search } = req.query;
    const filter = {};
    if (status && status !== "all") {
      filter.status = status;
    }
    if (paymentMethod && paymentMethod !== "all") {
      filter.paymentMethod = paymentMethod;
    }

    const [paymentsRaw, allPaymentsForSummary] = await Promise.all([
      Payment.find(filter)
        .populate("customer", "fullName email phone")
        .populate("provider", "businessName")
        .populate("booking", "bookingCode scheduledDate scheduledTime status paymentStatus paymentMethod")
        .sort({ createdAt: -1 })
        .limit(150)
        .lean(),
      Payment.find({}).select("paymentMethod status amountPaise refund").lean(),
    ]);

    const q = String(search || "").trim().toLowerCase();
    const payments = q
      ? paymentsRaw.filter((p) => {
          const code = p.booking?.bookingCode?.toLowerCase() || "";
          const orderId = p.razorpayOrderId?.toLowerCase() || "";
          const payId = p.razorpayPaymentId?.toLowerCase() || "";
          const custName = p.customer?.fullName?.toLowerCase() || "";
          const custEmail = p.customer?.email?.toLowerCase() || "";
          const idStr = String(p._id).toLowerCase();
          return (
            code.includes(q) ||
            orderId.includes(q) ||
            payId.includes(q) ||
            custName.includes(q) ||
            custEmail.includes(q) ||
            idStr.includes(q)
          );
        })
      : paymentsRaw;

    let razorpayCollectedPaise = 0;
    let codCollectedPaise = 0;
    let pendingCodPaise = 0;
    let totalRefundedPaise = 0;
    let successfulTransactionsCount = 0;

    for (const p of allPaymentsForSummary) {
      if (p.status === "captured") {
        successfulTransactionsCount += 1;
        if (p.paymentMethod === "cod") codCollectedPaise += p.amountPaise || 0;
        else razorpayCollectedPaise += p.amountPaise || 0;
      } else if (p.status === "pending_collection" && p.paymentMethod === "cod") {
        pendingCodPaise += p.amountPaise || 0;
      } else if (p.status === "refunded") {
        totalRefundedPaise += p.refund?.amountPaise || p.amountPaise || 0;
      }
    }

    return res.status(200).json({
      success: true,
      data: payments,
      summary: {
        totalCollectedRevenuePaise: razorpayCollectedPaise + codCollectedPaise,
        razorpayCollectedPaise,
        codCollectedPaise,
        pendingCodPaise,
        totalRefundedPaise,
        successfulTransactionsCount,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load payment transactions." });
  }
};

// POST /api/payments/admin/:paymentId/refund (Admin)
export const initiateRefund = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { reason, amountPaise } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(paymentId)) {
      return res.status(400).json({ success: false, message: "Invalid paymentId." });
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found." });
    }

    if (payment.paymentMethod === "cod") {
      return res.status(400).json({
        success: false,
        message: "Cash on Delivery (COD) payments cannot be refunded through Razorpay.",
      });
    }

    if (payment.status !== "captured" || !payment.razorpayPaymentId) {
      return res.status(400).json({
        success: false,
        message: "Only captured Razorpay payments can be refunded.",
      });
    }

    const alreadyRefunded = payment.refund?.amountPaise || 0;
    const refundablePaise = payment.amountPaise - alreadyRefunded;
    const requestedPaise =
      amountPaise !== undefined && amountPaise !== null && amountPaise !== ""
        ? Number(amountPaise)
        : refundablePaise;

    if (!Number.isInteger(requestedPaise) || requestedPaise <= 0 || requestedPaise > refundablePaise) {
      return res.status(400).json({
        success: false,
        message: `Refund amount must be between 1 and ${refundablePaise} paise.`,
      });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        message: "Payment gateway is not configured on the server.",
      });
    }

    const razorpay = getRazorpayClient();
    const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
      amount: requestedPaise,
      notes: { reason: String(reason || "Admin initiated refund").slice(0, 200) },
    });

    const newRefundedTotal = alreadyRefunded + (refund.amount || requestedPaise);
    payment.status = refund.status === "processed" ? "refunded" : "refund_pending";
    payment.refund = {
      razorpayRefundId: refund.id,
      amountPaise: newRefundedTotal,
      status: refund.status === "processed" ? "processed" : "pending",
      reason: String(reason || "").trim(),
      refundedBy: req.user._id,
      refundedAt: new Date(),
    };
    if (payment.commissionSnapshot) {
      payment.commissionSnapshot = applyRefundToCommissionSnapshot({
        snapshot: payment.commissionSnapshot,
        totalRefundedPaise: newRefundedTotal,
      });
    }
    await payment.save();

    await Booking.findByIdAndUpdate(payment.booking, {
      paymentStatus: payment.status === "refunded" ? "refunded" : "refund_pending",
    });

    await createNotification({
      recipient: payment.customer,
      role: "customer",
      title: payment.status === "refunded" ? "Refund Completed" : "Refund Initiated",
      message: `A refund of ₹${((refund.amount || requestedPaise) / 100).toFixed(2)} has been ${payment.status === "refunded" ? "completed" : "initiated"}.`,
      type: payment.status === "refunded" ? "refund_completed" : "refund_initiated",
      relatedBooking: payment.booking,
      relatedPayment: payment._id,
      link: "/customer/dashboard",
      dedupeKey: `refund_${payment.status}:customer:${payment._id}:${refund.id}`,
    });

    return res.status(200).json({
      success: true,
      message: "Refund initiated successfully.",
      data: payment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to initiate refund.",
    });
  }
};
