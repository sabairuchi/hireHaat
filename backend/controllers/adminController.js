import User from "../models/user.js";
import Provider from "../models/provider.js";
import mongoose from "mongoose";
import { isProviderDocumentId, safeDocumentMetadata, sendProviderDocumentDownload } from "../utils/providerDocumentAccess.js";
import { REQUIRED_PROVIDER_DOCUMENT_TYPES } from "../models/provider.js";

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
