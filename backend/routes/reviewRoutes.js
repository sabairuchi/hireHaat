import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import {
  createReview,
  getMyReviews,
  checkReviewEligibility,
  getPublicReviews,
  getPublicProviderReviews,
  getPublicServiceReviews,
  getProviderMyReviews,
  getAdminReviews,
  approveReview,
  rejectReview,
  deleteReview,
} from "../controllers/reviewController.js";

const router = express.Router();

// Customer
router.post("/", protect, authorizeRoles("customer"), createReview);
router.get("/my", protect, authorizeRoles("customer"), getMyReviews);
router.get("/eligibility/:bookingId", protect, authorizeRoles("customer"), checkReviewEligibility);

// Provider
router.get("/provider/my", protect, authorizeRoles("provider"), getProviderMyReviews);

// Public
router.get("/public", getPublicReviews);
router.get("/provider/:providerId", getPublicProviderReviews);
router.get("/service/:serviceId", getPublicServiceReviews);

// Admin
router.get("/admin", protect, authorizeRoles("admin"), getAdminReviews);
router.patch("/admin/:reviewId/approve", protect, authorizeRoles("admin"), approveReview);
router.patch("/admin/:reviewId/reject", protect, authorizeRoles("admin"), rejectReview);
router.delete("/admin/:reviewId", protect, authorizeRoles("admin"), deleteReview);

export default router;
