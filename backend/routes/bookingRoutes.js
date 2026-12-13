import express from "express";
import {
  cancelMyBooking,
  createBooking,
  getMyBookingById,
  listMyBookings,
  listProviderBookings,
  updateProviderBookingStatus,
} from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);

/* Customer routes */
router.post("/", authorizeRoles("customer"), createBooking);
router.get("/my", authorizeRoles("customer"), listMyBookings);
router.get("/provider", authorizeRoles("provider"), listProviderBookings);
router.patch("/provider/:id/status", authorizeRoles("provider"), updateProviderBookingStatus);
router.get("/:id", authorizeRoles("customer"), getMyBookingById);
router.patch("/:id/cancel", authorizeRoles("customer"), cancelMyBooking);

export default router;
