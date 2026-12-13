
import mongoose from "mongoose";

export const PROVIDER_DOCUMENT_TYPES = [
  "identity_proof",
  "address_proof",
];
export const REQUIRED_PROVIDER_DOCUMENT_TYPES = [...PROVIDER_DOCUMENT_TYPES];
export const MAX_PROVIDER_DOCUMENTS = REQUIRED_PROVIDER_DOCUMENT_TYPES.length;

const providerDocumentSchema = new mongoose.Schema({
  documentId: { type: String, required: true, immutable: true, match: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/ },
  documentType: { type: String, enum: PROVIDER_DOCUMENT_TYPES, required: true },
  filename: { type: String, required: true, immutable: true, match: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png)$/ },
  mimeType: { type: String, enum: ["application/pdf", "image/jpeg", "image/png"], required: true, immutable: true },
  fileSize: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024, immutable: true },
  checksum: { type: String, required: true, immutable: true, match: /^[a-f0-9]{64}$/ },
  uploadedAt: { type: Date, required: true, immutable: true },
}, { _id: false });

const providerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    businessName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    experienceYears: {
      type: Number,
      min: 0,
      default: 0,
    },

    serviceAreas: {
      type: [String],
      default: [],
    },

    categories: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "ServiceCategory" }],
      default: [],
    },

    services: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Service" }],
      default: [],
    },

    availabilityStatus: {
      type: String,
      enum: ["available", "unavailable"],
      default: "available",
    },

    documents: {
      type: [providerDocumentSchema],
      default: [],
      validate: {
        validator: (documents) => documents.length <= MAX_PROVIDER_DOCUMENTS,
        message: `A provider can upload at most ${MAX_PROVIDER_DOCUMENTS} documents.`,
      },
    },

    verificationStatus: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected"],
      default: "draft",
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Provider = mongoose.model("Provider", providerSchema);

export default Provider;
