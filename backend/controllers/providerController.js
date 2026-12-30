import Provider, { MAX_PROVIDER_DOCUMENTS, PROVIDER_DOCUMENT_TYPES } from "../models/provider.js";
import User from "../models/user.js";
import ServiceCategory from "../models/serviceCategory.js";
import Service from "../models/service.js";
import { removeStoredProviderDocument, storeProviderDocument } from "../utils/providerDocumentStorage.js";
import { isProviderDocumentId, safeDocumentMetadata, sendProviderDocumentDownload } from "../utils/providerDocumentAccess.js";
import { hasRequiredDocuments, missingRequiredDocuments } from "../utils/providerVerification.js";
import { notifyAdmins } from "../utils/notifications.js";
import crypto from "crypto";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const PHONE_REGEX = /^\+?[0-9]{7,15}$/;
const fields = [
  "fullName",
  "phone",
  "businessName",
  "description",
  "experienceYears",
  "serviceAreas",
  "categories",
  "services",
  "availabilityStatus",
];

const validate = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be an object.";
  const keys = Object.keys(body);
  if (!keys.length) return "Provide at least one field to update.";
  if (keys.some((key) => !fields.includes(key))) return "Request contains unsupported fields.";
  for (const key of keys) {
    const value = body[key];
    if (key === "fullName" && (typeof value !== "string" || value.trim().length < 2 || value.trim().length > 100)) {
      return "fullName must be between 2 and 100 characters.";
    }
    if (key === "phone" && (typeof value !== "string" || !PHONE_REGEX.test(value.trim()))) {
      return "phone must contain 7–15 digits (optional + prefix).";
    }
    if (key === "experienceYears" && (!Number.isInteger(value) || value < 0 || value > 80)) return "experienceYears must be an integer from 0 to 80.";
    if (key === "serviceAreas" && (!Array.isArray(value) || value.length > 50 || value.some((item) => typeof item !== "string" || !item.trim() || item.length > 100))) return "serviceAreas must be an array of up to 50 non-empty strings.";
    if (["businessName", "description"].includes(key) && (typeof value !== "string" || value.length > (key === "businessName" ? 150 : 1000))) return `${key} must be a valid string.`;
    if (key === "categories" && (!Array.isArray(value) || value.length > 20 || value.some((id) => typeof id !== "string" || !OBJECT_ID_REGEX.test(id)))) {
      return "categories must be an array of valid category IDs.";
    }
    if (key === "services" && (!Array.isArray(value) || value.length > 50 || value.some((id) => typeof id !== "string" || !OBJECT_ID_REGEX.test(id)))) {
      return "services must be an array of valid service IDs.";
    }
    if (key === "availabilityStatus" && !["available", "unavailable"].includes(value)) {
      return "availabilityStatus must be available or unavailable.";
    }
  }
  return null;
};

export const getProviderProfile = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id })
      .select("-documents")
      .populate("user", "fullName email phone accountStatus")
      .populate("categories", "name slug isActive")
      .populate("services", "name slug category isActive");
    if (!provider) return res.status(404).json({ success: false, message: "Provider profile not found." });
    return res.json({ success: true, data: provider });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to fetch provider profile." });
  }
};

export const updateProviderProfile = async (req, res) => {
  const error = validate(req.body, true);
  if (error) return res.status(400).json({ success: false, message: error });
  try {
    const providerUpdate = {};
    const userUpdate = {};

    if (req.body.fullName !== undefined) userUpdate.fullName = req.body.fullName.trim();
    if (req.body.phone !== undefined) userUpdate.phone = req.body.phone.trim();

    if (req.body.businessName !== undefined) providerUpdate.businessName = req.body.businessName.trim();
    if (req.body.description !== undefined) providerUpdate.description = req.body.description.trim();
    if (req.body.experienceYears !== undefined) providerUpdate.experienceYears = req.body.experienceYears;
    if (req.body.serviceAreas !== undefined) {
      providerUpdate.serviceAreas = [...new Set(req.body.serviceAreas.map((item) => item.trim()).filter(Boolean))];
    }
    if (req.body.availabilityStatus !== undefined) {
      providerUpdate.availabilityStatus = req.body.availabilityStatus;
    }

    if (req.body.categories !== undefined) {
      const uniqueCatIds = [...new Set(req.body.categories)];
      if (uniqueCatIds.length > 0) {
        const activeCats = await ServiceCategory.find({
          _id: { $in: uniqueCatIds },
          isActive: true,
        }).select("_id").lean();
        if (activeCats.length !== uniqueCatIds.length) {
          return res.status(400).json({
            success: false,
            message: "One or more selected categories are invalid or inactive.",
          });
        }
      }
      providerUpdate.categories = uniqueCatIds;
    }

    if (req.body.services !== undefined) {
      const uniqueSvcIds = [...new Set(req.body.services)];
      if (uniqueSvcIds.length > 0) {
        const activeSvcs = await Service.find({
          _id: { $in: uniqueSvcIds },
          isActive: true,
        })
          .populate("category", "isActive")
          .select("_id category")
          .lean();
        const validCount = activeSvcs.filter((s) => s.category && s.category.isActive).length;
        if (validCount !== uniqueSvcIds.length) {
          return res.status(400).json({
            success: false,
            message: "One or more selected services are invalid or inactive.",
          });
        }
      }
      providerUpdate.services = uniqueSvcIds;
    }

    if (Object.keys(userUpdate).length > 0) {
      await User.findOneAndUpdate(
        { _id: req.user._id, role: "provider" },
        { $set: userUpdate },
        { runValidators: true }
      );
    }

    const provider = await Provider.findOneAndUpdate(
      { user: req.user._id },
      Object.keys(providerUpdate).length > 0 ? { $set: providerUpdate } : {},
      { new: true, runValidators: true }
    )
      .select("-documents")
      .populate("user", "fullName email phone accountStatus")
      .populate("categories", "name slug isActive")
      .populate("services", "name slug category isActive");

    if (!provider) return res.status(404).json({ success: false, message: "Provider profile not found." });
    return res.json({ success: true, message: "Provider profile updated successfully.", data: provider });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to update provider profile." });
  }
};

export const persistProviderDocument = async ({ providerId, documentType, file, validation, directory }) => {
  let provider = await Provider.findOne({ user: providerId });
  if (!provider) {
    const error = new Error("Provider profile not found.");
    error.status = 404;
    throw error;
  }

  // Legacy profiles may still be pending despite lacking required documents.
  if (provider.verificationStatus === "pending" && !hasRequiredDocuments(provider.documents)) {
    provider = await Provider.findOneAndUpdate(
      { _id: provider._id, user: providerId, verificationStatus: "pending" },
      { $set: { verificationStatus: "draft", rejectionReason: "", reviewedBy: null, reviewedAt: null } },
      { new: true },
    );
    if (!provider) {
      const error = new Error("Verification status changed. Please try again.");
      error.status = 409;
      throw error;
    }
  }

  if (!["draft", "rejected"].includes(provider.verificationStatus)) {
    const error = new Error("Documents can only be changed while verification is draft or rejected.");
    error.status = 409;
    throw error;
  }

  const existingDocument = provider.documents?.find((document) => document.documentType === documentType);
  const storedDocument = await storeProviderDocument({
    buffer: file.buffer,
    detectedType: validation.detectedType,
    directory,
  });
  const metadata = {
    documentId: crypto.randomUUID(),
    documentType,
    filename: storedDocument.filename,
    mimeType: validation.mimeType,
    fileSize: storedDocument.fileSize,
    checksum: storedDocument.checksum,
    uploadedAt: storedDocument.uploadedAt,
  };

  try {
    const filter = {
      _id: provider._id,
      user: providerId,
      verificationStatus: { $in: ["draft", "rejected"] },
      ...(existingDocument
        ? { "documents.documentId": existingDocument.documentId }
        : {
          
          "documents.documentType": { $ne: documentType },
          $expr: {
             $lt: [
              { $size: { $ifNull: ["$documents", []] } }, 
              MAX_PROVIDER_DOCUMENTS
            ]
           }
           }),
    };
    const update = existingDocument
      ? { $set: { "documents.$": metadata } }
      : { $push: { documents: metadata } };
    const updatedProvider = await Provider.findOneAndUpdate(filter, update, { new: true, runValidators: true });
    if (!updatedProvider) {
      const error = new Error("Verification status changed or document limit reached. Please try again.");
      error.status = 409;
      throw error;
    }

    if (existingDocument) {
      try {
        await removeStoredProviderDocument({ filename: existingDocument.filename, directory });
      } catch {
        // The replacement is durable; later reconciliation can remove an orphaned old file.
      }
    }
    return metadata;
  } catch (error) {
    try {
      await removeStoredProviderDocument({ filename: storedDocument.filename, directory });
    } catch {
      // Avoid exposing storage details while preserving the original persistence error.
    }
    throw error;
  }
};

export const uploadProviderDocument = async (req, res) => {
  const { documentType } = req.body ?? {};
  if (typeof documentType !== "string" || !PROVIDER_DOCUMENT_TYPES.includes(documentType)) {
    return res.status(400).json({ success: false, message: "Provide a valid document type." });
  }
  if (!req.file || !req.documentValidation) {
    return res.status(400).json({ success: false, message: "A validated document file is required." });
  }

  try {
    const document = await persistProviderDocument({
      providerId: req.user._id,
      documentType,
      file: req.file,
      validation: req.documentValidation,
    });
    return res.status(201).json({ success: true, message: "Document uploaded successfully.", data: safeDocumentMetadata(document) });
  } catch (error) {
    const status = error.status ?? 500;
    if (status >= 500) {
      console.error("[uploadProviderDocument]", error?.code || error?.name, error?.message);
    }
    const message = status < 500 ? error.message : "Unable to store document.";
    return res.status(status).json({ success: false, message });
  }
};

export const submitProviderVerification = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) return res.status(404).json({ success: false, message: "Provider profile not found." });

    const missingDocuments = missingRequiredDocuments(provider.documents);
    if (missingDocuments.length) {
      return res.status(400).json({ success: false, message: `Missing required document: ${missingDocuments[0]}.` });
    }
    if (provider.verificationStatus === "pending") {
      return res.status(409).json({ success: false, message: "Verification is already pending." });
    }
    if (provider.verificationStatus === "approved") {
      return res.status(409).json({ success: false, message: "Approved providers cannot resubmit verification." });
    }

    const submitted = await Provider.findOneAndUpdate(
      {
        _id: provider._id,
        user: req.user._id,
        verificationStatus: { $in: ["draft", "rejected"] },
        "documents.documentType": { $all: PROVIDER_DOCUMENT_TYPES },
      },
      { $set: { verificationStatus: "pending", rejectionReason: "", reviewedBy: null, reviewedAt: null } },
      { new: true, runValidators: true },
    );
    if (!submitted) return res.status(409).json({ success: false, message: "Verification status changed. Please try again." });
    await notifyAdmins({
      title: "New Provider Verification Request",
      message: `${submitted.businessName || req.user.fullName || "A provider"} submitted documents for verification.`,
      type: "provider_verification",
      relatedEntityId: String(submitted._id),
      link: "/admin/provider-verifications",
      dedupeKeyPrefix: `provider_verification:${submitted._id}:${submitted.updatedAt?.getTime?.() || Date.now()}`,
    });
    return res.json({ success: true, message: "Verification submitted for review." });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to submit verification." });
  }
};

export const listProviderDocuments = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) return res.status(404).json({ success: false, message: "Provider profile not found." });
    return res.json({ success: true, data: (provider.documents ?? []).map(safeDocumentMetadata) });
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve documents." });
  }
};

export const downloadProviderDocument = async (req, res) => {
  const { documentId } = req.params ?? {};
  if (!isProviderDocumentId(documentId)) {
    return res.status(400).json({ success: false, message: "Invalid document ID." });
  }
  try {
    const provider = await Provider.findOne({ user: req.user._id, "documents.documentId": documentId });
    const document = provider?.documents?.find((item) => item.documentId === documentId);
    if (!document) return res.status(404).json({ success: false, message: "Document not found." });
    return sendProviderDocumentDownload(res, document);
  } catch {
    return res.status(500).json({ success: false, message: "Unable to retrieve document." });
  }
};
