import mongoose from "mongoose";

export const OFFERING_APPROVAL_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "suspended",
];

const providerServiceSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCategory",
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    image: {
      type: String,
      trim: true,
      default: "",
    },
    selectedVariants: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    approvalStatus: {
      type: String,
      enum: OFFERING_APPROVAL_STATUSES,
      default: "pending",
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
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

providerServiceSchema.index({ provider: 1, service: 1 }, { unique: true });
providerServiceSchema.index({ service: 1, approvalStatus: 1, isActive: 1 });

const ProviderService = mongoose.model("ProviderService", providerServiceSchema);

export default ProviderService;
