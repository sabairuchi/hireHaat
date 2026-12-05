import Provider, { MAX_PROVIDER_DOCUMENTS, PROVIDER_DOCUMENT_TYPES } from "../models/provider.js";
import { removeStoredProviderDocument, storeProviderDocument } from "../utils/providerDocumentStorage.js";
import { isProviderDocumentId, safeDocumentMetadata, sendProviderDocumentDownload } from "../utils/providerDocumentAccess.js";
import { hasRequiredDocuments, missingRequiredDocuments } from "../utils/providerVerification.js";
import crypto from "crypto";

const fields = ["businessName", "description", "experienceYears", "serviceAreas"];
const validate = (body, partial) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Request body must be an object.";
  const keys = Object.keys(body);
  if (!keys.length) return "Provide at least one field to update.";
  if (keys.some((key) => !fields.includes(key))) return "Request contains unsupported fields.";
  for (const key of keys) {
    const value = body[key];
    if (key === "experienceYears" && (!Number.isInteger(value) || value < 0 || value > 80)) return "experienceYears must be an integer from 0 to 80.";
    if (key === "serviceAreas" && (!Array.isArray(value) || value.length > 50 || value.some((item) => typeof item !== "string" || !item.trim() || item.length > 100))) return "serviceAreas must be an array of up to 50 non-empty strings.";
    if (["businessName", "description"].includes(key) && (typeof value !== "string" || value.length > (key === "businessName" ? 150 : 1000))) return `${key} must be a valid string.`;
  }
  return null;
};

export const getProviderProfile = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).select("-documents");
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
    const update = {};
    for (const [key, value] of Object.entries(req.body)) update[key] = Array.isArray(value) ? value.map((item) => item.trim()) : typeof value === "string" ? value.trim() : value;
    const provider = await Provider.findOneAndUpdate({ user: req.user._id }, { $set: update }, { new: true, runValidators: true }).select("-documents");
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
