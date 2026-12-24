
import express from "express";

import {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  forgotPassword,
  resetPassword,
  verifyEmail,
  verifyEmailCode,
  resendVerificationEmail,
} from "../controllers/authControllers.js";

import { loginLimiter } from "../middleware/authLimiter.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/login", loginLimiter, loginUser);

router.post("/register", registerUser); 

router.post("/login", loginUser);

router.post("/forgot-password", forgotPassword);

router.post("/reset-password/:token", resetPassword);

router.get("/verify-email/:token", verifyEmail);
router.post("/verify-email/:token", verifyEmail);
router.post("/verify-email-code", loginLimiter, verifyEmailCode);
router.post("/resend-verification", loginLimiter, resendVerificationEmail);

router.post("/refresh", refreshAccessToken);

router.post("/logout", logoutUser);

// Protected route
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authenticated user details fetched successfully.",
    data: {
      id: req.user._id,
      fullName: req.user.fullName,
      email: req.user.email,
      role: req.user.role,
      isEmailVerified: Boolean(req.user.isEmailVerified),
    },
  });
});

// Customer-only route
router.get(
  "/customer-only",
  protect,
  authorizeRoles("customer"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome Customer! Access granted.",
    });
  }
);

// Provider-only route
router.get(
  "/provider-only",
  protect,
  authorizeRoles("provider"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome Provider! Access granted.",
    });
  }
);

// Admin-only route
router.get(
  "/admin-only",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome Admin! Access granted.",
    });
  }
);

export default router;
