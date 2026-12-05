import express from "express";
import { changeAccountStatus, downloadProviderDocument, listProviderDocuments, listUsers, listVerificationRequests, reviewVerificationRequest } from "../controllers/adminController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();
router.use(protect, authorizeRoles("admin"));
router.get("/users", listUsers);
router.patch("/users/:id/status", changeAccountStatus);
router.get("/providers/verifications", listVerificationRequests);
router.patch("/providers/:id/verification", reviewVerificationRequest);
router.get("/providers/:providerId/documents", listProviderDocuments);
router.get("/providers/:providerId/documents/:documentId/download", downloadProviderDocument);
export default router;
