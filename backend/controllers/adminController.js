import User from "../models/user.js";
import Provider from "../models/provider.js";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { isProviderDocumentId, safeDocumentMetadata, sendProviderDocumentDownload } from "../utils/providerDocumentAccess.js";
import { REQUIRED_PROVIDER_DOCUMENT_TYPES } from "../models/provider.js";

const CUSTOMER_SAFE_PROJECTION =
  "fullName email phone role accountStatus isEmailVerified lastLogin addresses createdAt updatedAt";
const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listUsers = async (req, res) => {
  try {
    const users = await User.find().select("fullName email phone role accountStatus isEmailVerified createdAt").sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ success: true, data: users });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve users." });
  }
};

export const changeAccountStatus = async (req, res) => {
  const { status } = req.body ?? {};
  if (!/^[0-9a-fA-F]{24}$/.test(req.params.id) || !["active", "suspended", "deactivated"].includes(status)) {
    return res.status(400).json({ success: false, message: "Provide a valid user ID and account status." });
  }
  const targetUserId = new mongoose.Types.ObjectId(req.params.id);
  if (status !== "active" && targetUserId.equals(req.user._id ?? req.user.id)) {
    return res.status(400).json({ success: false, message: "You cannot deactivate your own admin account." });
  }
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { accountStatus: status, ...(status === "active" ? {} : { refreshTokenHash: null }) } }, { new: true }).select("fullName email role accountStatus");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    return res.json({ success: true, data: user });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to change account status." });
  }
};

export const listVerificationRequests = async (req, res) => {
  try {
    if (req.query?.includeAll === "true") {
      const requestedStatus = String(req.query?.status ?? "").trim();
      const filter = ["draft", "pending", "approved", "rejected"].includes(requestedStatus)
        ? { verificationStatus: requestedStatus }
        : {};

      const [providers, total, pending, approved, rejected] = await Promise.all([
        Provider.find(filter)
          .select("-documents")
          .populate("user", "fullName email phone accountStatus createdAt")
          .sort({ updatedAt: -1 })
          .limit(300)
          .lean(),
        Provider.countDocuments({}),
        Provider.countDocuments({ verificationStatus: "pending" }),
        Provider.countDocuments({ verificationStatus: "approved" }),
        Provider.countDocuments({ verificationStatus: "rejected" }),
      ]);

      return res.json({
        success: true,
        data: providers,
        summary: { total, pending, approved, rejected },
      });
    }

    const providers = await Provider.find({ verificationStatus: "pending", "documents.documentType": { $all: REQUIRED_PROVIDER_DOCUMENT_TYPES } }).select("-documents").populate("user", "fullName email phone accountStatus").sort({ createdAt: 1 }).lean();
    return res.json({ success: true, data: providers });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve verification requests." });
  }
};

export const reviewVerificationRequest = async (req, res) => {
  const { status, rejectionReason = "" } = req.body ?? {};
  if (!/^[0-9a-fA-F]{24}$/.test(req.params.id) || !["approved", "rejected"].includes(status) || typeof rejectionReason !== "string" || rejectionReason.length > 1000 || (status === "rejected" && rejectionReason.trim().length < 3)) {
    return res.status(400).json({ success: false, message: "Provide a valid provider ID and review decision." });
  }
  try {
    const provider = await Provider.findOneAndUpdate({ _id: req.params.id, verificationStatus: "pending", "documents.documentType": { $all: REQUIRED_PROVIDER_DOCUMENT_TYPES } }, { $set: { verificationStatus: status, rejectionReason: status === "rejected" ? rejectionReason.trim() : "", reviewedBy: req.user._id, reviewedAt: new Date() } }, { new: true, runValidators: true }).select("-documents");
    if (!provider) return res.status(404).json({ success: false, message: "Pending provider request not found." });
    return res.json({ success: true, data: provider });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to review provider request." });
  }
};

export const listProviderDocuments = async (req, res) => {
  const { providerId } = req.params ?? {};
  if (!/^[0-9a-fA-F]{24}$/.test(providerId ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid provider ID." });
  }
  try {
    const provider = await Provider.findById(providerId);
    if (!provider) return res.status(404).json({ success: false, message: "Provider profile not found." });
    return res.json({ success: true, data: (provider.documents ?? []).map(safeDocumentMetadata) });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve provider documents." });
  }
};

export const listCustomers = async (req, res) => {
  try {
    const search = String(req.query?.search ?? "").trim();
    const status = String(req.query?.status ?? "").trim().toLowerCase();
    const sortDir = String(req.query?.sort ?? "newest").toLowerCase() === "oldest" ? 1 : -1;
    const rawPage = Number(req.query?.page ?? 1);
    const rawLimit = Number(req.query?.limit ?? 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(Math.floor(rawLimit), 100)
        : 10;

    const filter = { role: "customer" };
    if (["active", "suspended", "deactivated"].includes(status)) {
      filter.accountStatus = status;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }];
    }

    const [
      customers,
      filteredTotal,
      totalCustomers,
      activeCustomers,
      suspendedCustomers,
      deactivatedCustomers,
    ] = await Promise.all([
      User.find(filter)
        .select(CUSTOMER_SAFE_PROJECTION)
        .sort({ createdAt: sortDir })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "customer", accountStatus: "active" }),
      User.countDocuments({ role: "customer", accountStatus: "suspended" }),
      User.countDocuments({ role: "customer", accountStatus: "deactivated" }),
    ]);

    return res.json({
      success: true,
      data: {
        items: customers,
        pagination: {
          page,
          limit,
          total: filteredTotal,
          totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
        },
        summary: {
          total: totalCustomers,
          active: activeCustomers,
          suspended: suspendedCustomers,
          deactivated: deactivatedCustomers,
        },
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve customers." });
  }
};

export const getCustomerDetails = async (req, res) => {
  if (!/^[0-9a-fA-F]{24}$/.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid customer ID." });
  }
  try {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" })
      .select(CUSTOMER_SAFE_PROJECTION)
      .lean();
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }
    return res.json({ success: true, data: customer });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve customer details." });
  }
};

export const listProviders = async (req, res) => {
  try {
    const search = String(req.query?.search ?? "").trim();
    const verificationStatus = String(req.query?.verificationStatus ?? "").trim().toLowerCase();
    const accountStatus = String(req.query?.accountStatus ?? "").trim().toLowerCase();
    const availabilityStatus = String(req.query?.availabilityStatus ?? "").trim().toLowerCase();
    const categoryId = String(req.query?.category ?? "").trim();

    const rawPage = Number(req.query?.page ?? 1);
    const rawLimit = Number(req.query?.limit ?? 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(Math.floor(rawLimit), 100)
        : 10;

    const filter = {};
    if (["draft", "pending", "approved", "rejected"].includes(verificationStatus)) {
      filter.verificationStatus = verificationStatus;
    }
    if (["available", "unavailable"].includes(availabilityStatus)) {
      filter.availabilityStatus = availabilityStatus;
    }
    if (/^[0-9a-fA-F]{24}$/.test(categoryId)) {
      filter.categories = categoryId;
    }

    if (["active", "suspended", "deactivated"].includes(accountStatus)) {
      const matchingUsers = await User.find({
        role: "provider",
        accountStatus,
      })
        .select("_id")
        .lean();
      filter.user = { $in: matchingUsers.map((u) => u._id) };
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      const matchingUsers = await User.find({
        role: "provider",
        $or: [{ fullName: rx }, { email: rx }, { phone: rx }],
      })
        .select("_id")
        .lean();
      const userIds = matchingUsers.map((u) => u._id);

      filter.$or = [
        { businessName: rx },
        { serviceAreas: rx },
        ...(userIds.length > 0 ? [{ user: { $in: userIds } }] : []),
      ];
    }

    const [
      items,
      filteredTotal,
      totalProviders,
      approvedCount,
      pendingCount,
      activeUsersCount,
      suspendedUsersCount,
    ] = await Promise.all([
      Provider.find(filter)
        .select("-documents")
        .populate("user", "fullName email phone accountStatus isEmailVerified lastLogin createdAt")
        .populate("categories", "name slug isActive")
        .populate("services", "name slug isActive")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Provider.countDocuments(filter),
      Provider.countDocuments({}),
      Provider.countDocuments({ verificationStatus: "approved" }),
      Provider.countDocuments({ verificationStatus: "pending" }),
      User.countDocuments({ role: "provider", accountStatus: "active" }),
      User.countDocuments({ role: "provider", accountStatus: "suspended" }),
    ]);

    return res.json({
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total: filteredTotal,
          totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
        },
        summary: {
          total: totalProviders,
          active: activeUsersCount,
          suspended: suspendedUsersCount,
          approved: approvedCount,
          pending: pendingCount,
        },
      },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve providers." });
  }
};

export const getProviderDetails = async (req, res) => {
  if (!/^[0-9a-fA-F]{24}$/.test(req.params.id ?? "")) {
    return res.status(400).json({ success: false, message: "Invalid provider ID." });
  }
  try {
    const provider = await Provider.findById(req.params.id)
      .select("-documents")
      .populate("user", "fullName email phone accountStatus isEmailVerified lastLogin createdAt")
      .populate("categories", "name slug isActive")
      .populate("services", "name slug isActive")
      .lean();
    if (!provider) {
      return res.status(404).json({ success: false, message: "Provider not found." });
    }
    return res.json({ success: true, data: provider });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve provider details." });
  }
};

export const downloadProviderDocument = async (req, res) => {
  const { providerId, documentId } = req.params ?? {};
  if (!/^[0-9a-fA-F]{24}$/.test(providerId ?? "") || !isProviderDocumentId(documentId)) {
    return res.status(400).json({ success: false, message: "Invalid provider or document ID." });
  }
  try {
    const provider = await Provider.findOne({ _id: providerId, "documents.documentId": documentId });
    const document = provider?.documents?.find((item) => item.documentId === documentId);
    if (!document) return res.status(404).json({ success: false, message: "Document not found." });
    return sendProviderDocumentDownload(res, document);
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve document." });
  }
};

export const getAdminProfile = async (req, res) => {
  try {
    const admin = await User.findOne({ _id: req.user._id, role: "admin" })
      .select("fullName email phone role accountStatus isEmailVerified lastLogin createdAt updatedAt")
      .lean();
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin profile not found." });
    }
    return res.json({ success: true, data: admin });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve admin profile." });
  }
};

export const updateAdminProfile = async (req, res) => {
  try {
    const { fullName, phone } = req.body ?? {};
    const updates = {};

    if (fullName !== undefined) {
      const trimmedName = String(fullName).trim();
      if (trimmedName.length < 2 || trimmedName.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Full name must be between 2 and 100 characters.",
        });
      }
      updates.fullName = trimmedName;
    }

    if (phone !== undefined) {
      const trimmedPhone = String(phone).trim();
      if (!/^\+?[0-9]{7,15}$/.test(trimmedPhone)) {
        return res.status(400).json({
          success: false,
          message: "Phone number must contain 7–15 digits (optional + prefix).",
        });
      }
      updates.phone = trimmedPhone;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide fullName or phone to update.",
      });
    }

    const updated = await User.findOneAndUpdate(
      { _id: req.user._id, role: "admin" },
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select("fullName email phone role accountStatus isEmailVerified lastLogin createdAt updatedAt")
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: "Admin profile not found." });
    }

    return res.json({
      success: true,
      message: "Admin profile updated successfully.",
      data: updated,
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to update admin profile." });
  }
};

export const changeAdminPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide your current password and a new password (8–128 characters).",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from your current password.",
      });
    }

    const admin = await User.findOne({ _id: req.user._id, role: "admin" }).select("+password");
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin account not found." });
    }

    const matches = await bcrypt.compare(currentPassword, admin.password);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    admin.password = await bcrypt.hash(newPassword, 12);
    await admin.save();

    return res.json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to update password." });
  }
};
