import express from "express";
import {
  addCustomerAddress,
  deleteCustomerAddress,
  getCustomerAddresses,
  getCustomerProfile,
  updateCustomerAddress,
  updateCustomerProfile,
} from "../controllers/customerController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("customer"));

router.get("/profile", getCustomerProfile);
router.put("/profile", updateCustomerProfile);
router.get("/addresses", getCustomerAddresses);
router.post("/addresses", addCustomerAddress);
router.put("/addresses/:id", updateCustomerAddress);
router.delete("/addresses/:id", deleteCustomerAddress);

export default router;
