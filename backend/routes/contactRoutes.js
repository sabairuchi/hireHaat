import express from "express";
import rateLimit from "express-rate-limit";
import { submitContactEnquiry } from "../controllers/supportController.js";

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many enquiries submitted. Please try again later.",
  },
});

router.post("/", contactLimiter, submitContactEnquiry);

export default router;
