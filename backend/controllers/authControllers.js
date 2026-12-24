import User from "../models/user.js";
import Provider from "../models/provider.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import mongoose from "mongoose";
import { isPasswordResetEmailConfigured, sendPasswordResetEmail } from "../utils/email.js";

const RESET_TOKEN_EXPIRY_MS = 15 * 60 * 1000;
const GENERIC_FORGOT_PASSWORD_RESPONSE = {
  success: true,
  message: "If an account exists for this email, a password reset link has been sent.",
};

const deploymentSupportsTransactions = () => {
  const topologyType = mongoose.connection.client?.topology?.description?.type;
  return mongoose.connection.readyState === 1 &&
    ["ReplicaSetWithPrimary", "Sharded"].includes(topologyType);
};

const createProviderUserAndProfile = async (userData, providerData) => {
  if (deploymentSupportsTransactions()) {
    const session = await mongoose.startSession();
    let user;
    try {
      await session.withTransaction(async () => {
        [user] = await User.create([userData], { session });
        await Provider.create([{ user: user._id, ...providerData }], { session });
      });
      return user;
    } finally {
      await session.endSession();
    }
  }

  let user;
  try {
    user = await User.create(userData);
    await Provider.create({ user: user._id, ...providerData });
    return user;
  } catch (error) {
    if (user) {
      try {
        await User.deleteOne({ _id: user._id });
      } catch (cleanupError) {
        console.error("Provider registration cleanup failed:", cleanupError);
      }
    }
    throw error;
  }
};

// @desc    Register a new customer or provider
// @route   POST /api/auth/register
// @access  Public

export const registerUser = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ success: false, message: "Request body must be an object." });
    }
    const { fullName, email, phone, password, role, businessName } = req.body;

    // 1. Check required fields
    if (!fullName || !email || !phone || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    // 2. Only customer and provider registration allowed
    if (!["customer", "provider"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration role.",
      });
    }

    // 3. Validate password length
    if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 100 ||
      typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 254 ||
      typeof phone !== "string" || !/^\+?[0-9]{7,15}$/.test(phone.trim()) ||
      typeof password !== "string" || password.length < 8 || password.length > 128 ||
      (businessName !== undefined && (typeof businessName !== "string" || businessName.length > 150))) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid name, email, phone, password, and business name.",
      });
    }

    // 4. Check whether email already exists
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // 5. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 6. Generate email verification token for customers only
    let verificationToken = null;
    let verificationTokenHash = null;
    let emailVerificationExpires = null;

    if (role === "customer") {
      verificationToken = crypto.randomBytes(32).toString("hex");

      verificationTokenHash = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

      emailVerificationExpires = new Date(Date.now() + 15 * 60 * 1000);
    }

    // 7. Create user
    const userData = {
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password: hashedPassword,
      role,

      ...(role === "customer" && {
        isEmailVerified: false,
        emailVerificationToken: verificationTokenHash,
        emailVerificationExpires,
      }),

    };


    // 7. Create provider profile if role is provider
    const user = role === "provider"
      ? await createProviderUserAndProfile(userData, {
        businessName: businessName?.trim() || "",
        verificationStatus: "draft",
      })
      : await User.create(userData);

    // 8. Send successful response
    return res.status(201).json({
      success: true,
      message:
        role === "provider"
          ? "Provider account created. Submit required documents for verification."
          : "Customer account created successfully.",
      data: {
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          accountStatus: user.accountStatus,
          isEmailVerified: user.isEmailVerified,
        },
      },
    });
  } catch (error) {
    // Handle duplicate email database error
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    console.error("Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during registration.",
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be an object.",
      });
    }
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (user.accountStatus !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const accessToken = jwt.sign(
      {
        id: user._id.toString(),
        role: user.role,
      },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: "15m" },
    );

    const refreshToken = jwt.sign(
      {
        id: user._id.toString(),
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" },
    );

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    user.refreshTokenHash = refreshTokenHash;

    user.lastLogin = new Date();
    await user.save();

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        accessToken,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          accountStatus: user.accountStatus,
          isEmailVerified: user.isEmailVerified,
        },
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during login.",
    });
  }
};

export const forgotPassword = async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) ||
    typeof req.body.email !== "string" ||
    req.body.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.email.trim())) {
    return res.status(400).json({ success: false, message: "Please provide a valid email address." });
  }

  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    const emailConfigured = isPasswordResetEmailConfigured();

    console.log("[ForgotPassword] Diagnostic check:", {
      userFound: Boolean(user),
      hasResendApiKey: Boolean(process.env.RESEND_API_KEY),
      hasEmailFrom: Boolean(process.env.EMAIL_FROM),
      hasFrontendUrl: Boolean(process.env.FRONTEND_URL),
      emailConfigured,
    });

    if (!user || !emailConfigured) {
      console.log("[ForgotPassword] Skipping email send:", {
        reason: !user ? "user_not_found" : "email_not_configured",
      });
      return res.status(200).json(GENERIC_FORGOT_PASSWORD_RESPONSE);
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

    await User.updateOne(
      { _id: user._id },
      { $set: { passwordResetToken: tokenHash, passwordResetExpires: expiresAt } },
    );

    console.log("[ForgotPassword] Calling sendPasswordResetEmail...");
    const delivered = await sendPasswordResetEmail({ to: user.email, token });
    console.log("[ForgotPassword] sendPasswordResetEmail result:", { delivered });
    if (!delivered) {
      await User.updateOne(
        { _id: user._id, passwordResetToken: tokenHash },
        { $unset: { passwordResetToken: 1, passwordResetExpires: 1 } },
      );
    }

    return res.status(200).json(GENERIC_FORGOT_PASSWORD_RESPONSE);
  } catch (error) {
    console.error("[ForgotPassword] Unexpected error:", error?.message || error);
    return res.status(200).json(GENERIC_FORGOT_PASSWORD_RESPONSE);
  }
};

export const resetPassword = async (req, res) => {
  const { token } = req.params ?? {};
  if (!/^[0-9a-f]{64}$/i.test(token ?? "") ||
    !req.body || typeof req.body !== "object" || Array.isArray(req.body) ||
    typeof req.body.password !== "string" ||
    req.body.password.length < 8 || req.body.password.length > 128) {
    return res.status(400).json({ success: false, message: "Provide a valid reset token and password." });
  }

  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const password = await bcrypt.hash(req.body.password, 12);
    const user = await User.findOneAndUpdate(
      { passwordResetToken: tokenHash, passwordResetExpires: { $gt: new Date() } },
      {
        $set: { password, refreshTokenHash: null },
        $unset: { passwordResetToken: 1, passwordResetExpires: 1 },
      },
      { new: true },
    );

    if (!user) {
      console.warn("[ResetPassword] Token lookup failed:", {
        tokenLength: token.length,
      });
      return res.status(400).json({ success: false, message: "Invalid or expired reset token." });
    }

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please log in again.",
      data: {
        role: user.role,
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Server error during password reset." });
  }
};

export const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token not provided.",
      });
    }

    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET
    );

    const user = await User.findById(decoded.id).select(
      "+refreshTokenHash"
    );

    if (!user || user.accountStatus !== "active") {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token or inactive account.",
      });
    }

    const incomingTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    if (user.refreshTokenHash !== incomingTokenHash) {
      return res.status(401).json({
        success: false,
        message: "Refresh token is invalid or already used.",
      });
    }

    const newAccessToken = jwt.sign(
      {
        id: user._id.toString(),
        role: user.role,
      },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: "15m" }
    );

    const newRefreshToken = jwt.sign(
      {
        id: user._id.toString(),
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    const newHash = crypto
      .createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");
    const rotated = await User.updateOne(
      { _id: user._id, accountStatus: "active", refreshTokenHash: incomingTokenHash },
      { $set: { refreshTokenHash: newHash } },
    );
    if (rotated.modifiedCount !== 1) {
      return res.status(401).json({ success: false, message: "Refresh token is invalid or already used." });
    }

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully.",
      data: {
        accessToken: newAccessToken,
      },
    });
  } catch (error) {
    console.error("Refresh Token Error:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired refresh token.",
    });
  }
};

export const logoutUser = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      try {
        const decoded = jwt.verify(
          refreshToken,
          process.env.JWT_REFRESH_SECRET
        );

        const user = await User.findById(decoded.id).select(
          "+refreshTokenHash"
        );

        if (user) {
          const incomingTokenHash = crypto
            .createHash("sha256")
            .update(refreshToken)
            .digest("hex");

          if (user.refreshTokenHash === incomingTokenHash) {
            user.refreshTokenHash = null;
            await user.save();
          }
        }
      } catch (error) {
        // Invalid or expired refresh token.
        // Cookie will still be cleared.
      }
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      success: true,
      message: "Logout successful.",
    });
  } catch (error) {
    console.error("Logout Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during logout.",
    });
  }
};
