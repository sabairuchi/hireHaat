import express from "express";
import {
  changeAccountStatus,
  changeAdminPassword,
  downloadProviderDocument,
  getAdminProfile,
  getCustomerDetails,
  getProviderDetails,
  listCustomers,
  listProviderDocuments,
  listProviders,
  listUsers,
  listVerificationRequests,
  reviewVerificationRequest,
  updateAdminProfile,
} from "../controllers/adminController.js";
import {
  adminCreateCuratedProvider,
  adminDeleteCuratedProvider,
  adminGetCuratedProviderById,
  adminListCuratedProviders,
  adminUpdateCuratedProvider,
  adminUpdateCuratedVisibility,
} from "../controllers/curatedProviderController.js";
import {
  adminCreateCategory,
  adminCreateService,
  adminDeleteCategory,
  adminDeleteService,
  adminGetCatalogueSummary,
  adminListCategories,
  adminListServices,
  adminToggleCategoryStatus,
  adminToggleServiceStatus,
  adminUpdateCategory,
  adminUpdateService,
} from "../controllers/catalogueController.js";
import {
  adminGetEnquiryById,
  adminListEnquiries,
  adminUpdateEnquiry,
} from "../controllers/supportController.js";
import { adminGetReports } from "../controllers/reportsController.js";
import {
  adminGetCommissionReport,
  adminGetCommissionSettings,
  adminUpdateCommissionSettings,
} from "../controllers/commissionController.js";
import {
  adminListOfferings,
  adminReviewOffering,
} from "../controllers/providerServiceController.js";
import {
  adminListBookings,
  adminUpdateBookingStatus,
} from "../controllers/bookingController.js";
import { uploadCuratedProviderImage } from "../middleware/curatedImageUpload.js";
import { uploadCatalogueImage } from "../middleware/catalogueImageUpload.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();
router.use(protect, authorizeRoles("admin"));
router.get("/users", listUsers);
router.patch("/users/:id/status", changeAccountStatus);
router.get("/customers", listCustomers);
router.get("/customers/:id", getCustomerDetails);
router.get("/providers", listProviders);
router.get("/providers/verifications", listVerificationRequests);
router.get("/providers/:id", getProviderDetails);
router.patch("/providers/:id/verification", reviewVerificationRequest);
router.get("/providers/:providerId/documents", listProviderDocuments);
router.get("/providers/:providerId/documents/:documentId/download", downloadProviderDocument);

router.get("/curated-providers", adminListCuratedProviders);
router.post("/curated-providers", uploadCuratedProviderImage, adminCreateCuratedProvider);
router.get("/curated-providers/:id", adminGetCuratedProviderById);
router.put("/curated-providers/:id", uploadCuratedProviderImage, adminUpdateCuratedProvider);
router.patch("/curated-providers/:id/visibility", adminUpdateCuratedVisibility);
router.delete("/curated-providers/:id", adminDeleteCuratedProvider);

router.get("/catalogue/summary", adminGetCatalogueSummary);
router.get("/catalogue/categories", adminListCategories);
router.post("/catalogue/categories", uploadCatalogueImage, adminCreateCategory);
router.put("/catalogue/categories/:id", uploadCatalogueImage, adminUpdateCategory);
router.patch("/catalogue/categories/:id/status", adminToggleCategoryStatus);
router.delete("/catalogue/categories/:id", adminDeleteCategory);

router.get("/catalogue/services", adminListServices);
router.post("/catalogue/services", uploadCatalogueImage, adminCreateService);
router.put("/catalogue/services/:id", uploadCatalogueImage, adminUpdateService);
router.patch("/catalogue/services/:id/status", adminToggleServiceStatus);
router.delete("/catalogue/services/:id", adminDeleteService);
router.get("/offerings", adminListOfferings);
router.patch("/offerings/:id/review", adminReviewOffering);
router.get("/bookings", adminListBookings);
router.patch("/bookings/:id/status", adminUpdateBookingStatus);

router.get("/enquiries", adminListEnquiries);
router.get("/enquiries/:id", adminGetEnquiryById);
router.patch("/enquiries/:id", adminUpdateEnquiry);

router.get("/reports", adminGetReports);
router.get("/reports/commission", adminGetCommissionReport);
router.get("/settings/commission", adminGetCommissionSettings);
router.put("/settings/commission", adminUpdateCommissionSettings);

router.get("/profile", getAdminProfile);
router.put("/profile", updateAdminProfile);
router.put("/change-password", changeAdminPassword);
export default router;
