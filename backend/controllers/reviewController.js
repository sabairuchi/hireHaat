import mongoose from "mongoose";
import Review from "../models/review.js";
import Booking from "../models/booking.js";
import Provider from "../models/provider.js";

export async function aggregateApprovedRatingSummary(matchFilter) {
  const rows = await Review.aggregate([
    { $match: { ...matchFilter, status: "approved" } },
    {
      $group: {
        _id: null,
        totalReviews: { $sum: 1 },
        averageRating: { $avg: "$rating" },
        star5: { $sum: { $cond: [{ $eq: ["$rating", 5] }, 1, 0] } },
        star4: { $sum: { $cond: [{ $eq: ["$rating", 4] }, 1, 0] } },
        star3: { $sum: { $cond: [{ $eq: ["$rating", 3] }, 1, 0] } },
        star2: { $sum: { $cond: [{ $eq: ["$rating", 2] }, 1, 0] } },
        star1: { $sum: { $cond: [{ $eq: ["$rating", 1] }, 1, 0] } },
      },
    },
  ]);

  const row = rows[0];
  if (!row) {
    return {
      averageRating: 0,
      totalReviews: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  }

  return {
    averageRating: Number((row.averageRating || 0).toFixed(2)),
    totalReviews: row.totalReviews || 0,
    distribution: {
      5: row.star5 || 0,
      4: row.star4 || 0,
      3: row.star3 || 0,
      2: row.star2 || 0,
      1: row.star1 || 0,
    },
  };
}

// POST /api/reviews (Customer)
export const createReview = async (req, res) => {
  try {
    const { bookingId, rating, title, comment } = req.body || {};

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Valid bookingId is required." });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be an integer between 1 and 5." });
    }

    const cleanComment = String(comment || "").trim();
    if (cleanComment.length < 5 || cleanComment.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Review comment must be between 5 and 1000 characters.",
      });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (booking.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to review this booking." });
    }

    if (booking.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Only completed bookings can be reviewed.",
      });
    }

    const existing = await Review.findOne({ booking: booking._id });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A review has already been submitted for this booking.",
      });
    }

    const review = await Review.create({
      customer: req.user._id,
      provider: booking.provider,
      booking: booking._id,
      service: booking.service,
      rating: numericRating,
      title: String(title || "").trim().slice(0, 120),
      comment: cleanComment,
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Review submitted and pending admin approval.",
      data: review,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A review has already been submitted for this booking.",
      });
    }
    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to submit review.",
    });
  }
};

// GET /api/reviews/my (Customer)
export const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ customer: req.user._id })
      .populate("provider", "businessName")
      .populate("service", "name slug")
      .populate("booking", "bookingCode scheduledDate")
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ success: true, data: reviews });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load your reviews." });
  }
};

// GET /api/reviews/eligibility/:bookingId (Customer)
export const checkReviewEligibility = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Valid bookingId is required." });
    }

    const booking = await Booking.findById(bookingId).select("customer status");
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }
    if (booking.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized." });
    }

    const existing = await Review.findOne({ booking: booking._id }).lean();
    const eligible = booking.status === "completed" && !existing;

    return res.status(200).json({
      success: true,
      data: {
        eligible,
        reason: existing
          ? "Already reviewed"
          : booking.status !== "completed"
          ? "Booking not completed"
          : "",
        review: existing || null,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to check review eligibility." });
  }
};

// GET /api/reviews/public (Public - approved only, safe fields)
export const getPublicReviews = async (req, res) => {
  try {
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));
    const reviews = await Review.find({ status: "approved" })
      .populate("customer", "fullName")
      .populate({
        path: "service",
        select: "name slug category",
        populate: { path: "category", select: "name" },
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const safeReviews = reviews.map((r) => ({
      _id: r._id,
      rating: r.rating,
      title: r.title || "",
      comment: r.comment,
      createdAt: r.createdAt,
      customerName: r.customer?.fullName || "HireHaat Customer",
      serviceName: r.service?.name || "Service",
      categoryName: r.service?.category?.name || "",
    }));

    return res.status(200).json({
      success: true,
      data: safeReviews,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load customer reviews.",
    });
  }
};

// GET /api/reviews/provider/:providerId (Public - approved only)
export const getPublicProviderReviews = async (req, res) => {
  try {
    const { providerId } = req.params;
    if (!providerId || !mongoose.Types.ObjectId.isValid(providerId)) {
      return res.status(400).json({ success: false, message: "Valid providerId is required." });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const providerObjId = new mongoose.Types.ObjectId(providerId);

    const [reviews, summary] = await Promise.all([
      Review.find({ provider: providerObjId, status: "approved" })
        .populate("customer", "fullName")
        .populate("service", "name slug")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      aggregateApprovedRatingSummary({ provider: providerObjId }),
    ]);

    return res.status(200).json({
      success: true,
      data: reviews,
      summary,
      pagination: { page, limit, total: summary.totalReviews },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load provider reviews." });
  }
};

// GET /api/reviews/service/:serviceId (Public - approved only)
export const getPublicServiceReviews = async (req, res) => {
  try {
    const { serviceId } = req.params;
    if (!serviceId || !mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({ success: false, message: "Valid serviceId is required." });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const serviceObjId = new mongoose.Types.ObjectId(serviceId);

    const [reviews, summary] = await Promise.all([
      Review.find({ service: serviceObjId, status: "approved" })
        .populate("customer", "fullName")
        .populate("provider", "businessName")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      aggregateApprovedRatingSummary({ service: serviceObjId }),
    ]);

    return res.status(200).json({
      success: true,
      data: reviews,
      summary,
      pagination: { page, limit, total: summary.totalReviews },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load service reviews." });
  }
};

// GET /api/reviews/provider/my (Provider - own approved reviews only)
export const getProviderMyReviews = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("_id");
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider profile not found." });
    }

    const [reviews, summary] = await Promise.all([
      Review.find({ provider: provider._id, status: "approved" })
        .populate("customer", "fullName")
        .populate("service", "name")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      aggregateApprovedRatingSummary({ provider: provider._id }),
    ]);

    return res.status(200).json({
      success: true,
      data: reviews,
      summary,
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load provider reviews." });
  }
};

// GET /api/reviews/admin (Admin)
export const getAdminReviews = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== "all") {
      filter.status = status;
    }

    const [reviewsRaw, totalReviews, pendingReviews, approvedReviews, rejectedReviews, avgRows] =
      await Promise.all([
        Review.find(filter)
          .populate("customer", "fullName email")
          .populate("provider", "businessName")
          .populate("service", "name")
          .populate("booking", "bookingCode")
          .sort({ createdAt: -1 })
          .limit(150)
          .lean(),
        Review.countDocuments({}),
        Review.countDocuments({ status: "pending" }),
        Review.countDocuments({ status: "approved" }),
        Review.countDocuments({ status: "rejected" }),
        Review.aggregate([
          { $match: { status: "approved" } },
          { $group: { _id: null, avg: { $avg: "$rating" } } },
        ]),
      ]);

    const q = String(search || "").trim().toLowerCase();
    const reviews = q
      ? reviewsRaw.filter((r) => {
          const cust = r.customer?.fullName?.toLowerCase() || "";
          const prov = r.provider?.businessName?.toLowerCase() || "";
          const code = r.booking?.bookingCode?.toLowerCase() || "";
          const title = r.title?.toLowerCase() || "";
          const comment = r.comment?.toLowerCase() || "";
          return (
            cust.includes(q) ||
            prov.includes(q) ||
            code.includes(q) ||
            title.includes(q) ||
            comment.includes(q)
          );
        })
      : reviewsRaw;

    return res.status(200).json({
      success: true,
      data: reviews,
      summary: {
        totalReviews,
        pendingReviews,
        approvedReviews,
        rejectedReviews,
        averageApprovedRating: Number((avgRows?.[0]?.avg || 0).toFixed(2)),
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to load reviews." });
  }
};

// PATCH /api/reviews/admin/:reviewId/approve (Admin)
export const approveReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!reviewId || !mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ success: false, message: "Valid reviewId is required." });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    if (review.status === "approved") {
      return res.status(400).json({ success: false, message: "Review is already approved." });
    }

    review.status = "approved";
    review.adminResponse = String(req.body?.adminResponse || "").trim().slice(0, 500);
    review.reviewedBy = req.user._id;
    review.reviewedAt = new Date();
    await review.save();

    return res.status(200).json({
      success: true,
      message: "Review approved.",
      data: review,
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to approve review." });
  }
};

// PATCH /api/reviews/admin/:reviewId/reject (Admin)
export const rejectReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const reason = String(req.body?.reason || req.body?.adminResponse || "").trim();

    if (!reviewId || !mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ success: false, message: "Valid reviewId is required." });
    }

    if (!reason) {
      return res.status(400).json({ success: false, message: "Rejection reason is required." });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    if (review.status === "rejected") {
      return res.status(400).json({ success: false, message: "Review is already rejected." });
    }

    review.status = "rejected";
    review.adminResponse = reason.slice(0, 500);
    review.reviewedBy = req.user._id;
    review.reviewedAt = new Date();
    await review.save();

    return res.status(200).json({
      success: true,
      message: "Review rejected.",
      data: review,
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to reject review." });
  }
};

// DELETE /api/reviews/admin/:reviewId (Admin)
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!reviewId || !mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ success: false, message: "Valid reviewId is required." });
    }

    const deleted = await Review.findByIdAndDelete(reviewId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Review deleted.",
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to delete review." });
  }
};
