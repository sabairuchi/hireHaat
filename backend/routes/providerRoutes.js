import express from "express";
import { downloadProviderDocument, getProviderProfile, listProviderDocuments, submitProviderVerification, updateProviderProfile, uploadProviderDocument } from "../controllers/providerController.js";
import {
  createProviderOffering,
  listMyOfferings,
  toggleProviderOfferingStatus,
  updateProviderOffering,
} from "../controllers/providerServiceController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { uploadProviderDocument as uploadDocument } from "../middleware/documentUpload.js";
import { uploadCatalogueImage } from "../middleware/catalogueImageUpload.js";

const router = express.Router();
router.use(protect, authorizeRoles("provider"));
router.get("/profile", getProviderProfile);
router.put("/profile", updateProviderProfile);
router.post("/documents", uploadDocument, uploadProviderDocument);
router.get("/documents", listProviderDocuments);
router.get("/documents/:documentId/download", downloadProviderDocument);
router.post("/verification/submit", submitProviderVerification);
router.get("/offerings", listMyOfferings);
router.post("/offerings", uploadCatalogueImage, createProviderOffering);
router.put("/offerings/:id", uploadCatalogueImage, updateProviderOffering);
router.patch("/offerings/:id/status", toggleProviderOfferingStatus);
export default router;
