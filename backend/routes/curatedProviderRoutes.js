import express from "express";
import {
  publicGetCuratedProviderBySlug,
  publicListCuratedProviders,
} from "../controllers/curatedProviderController.js";

const router = express.Router();

router.get("/", publicListCuratedProviders);
router.get("/:slug", publicGetCuratedProviderBySlug);

export default router;
