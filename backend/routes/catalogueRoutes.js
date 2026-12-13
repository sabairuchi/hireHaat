import express from "express";
import {
  publicGetServiceBySlug,
  publicListCategories,
  publicListServices,
} from "../controllers/catalogueController.js";

const router = express.Router();

router.get("/categories", publicListCategories);
router.get("/services", publicListServices);
router.get("/services/:slug", publicGetServiceBySlug);

export default router;
