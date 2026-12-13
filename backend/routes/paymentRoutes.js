import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import {
  createOrder,
  verifyPayment,
  selectCodPayment,
  confirmCodCollection,
  getMyPayments,
  getAdminPayments,
  initiateRefund,
} from "../controllers/paymentController.js";

const router = express.Router();

router.post("/create-order", protect, authorizeRoles("customer"), createOrder);
router.post("/verify", protect, authorizeRoles("customer"), verifyPayment);
router.post("/cod", protect, authorizeRoles("customer"), selectCodPayment);
router.get("/my", protect, authorizeRoles("customer"), getMyPayments);

router.post("/provider/cod/:bookingId/confirm", protect, authorizeRoles("provider"), confirmCodCollection);

router.get("/admin", protect, authorizeRoles("admin"), getAdminPayments);
router.post("/admin/:paymentId/refund", protect, authorizeRoles("admin"), initiateRefund);

export default router;
