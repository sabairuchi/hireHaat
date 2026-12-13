import mongoose from "mongoose";

export const ENQUIRY_TYPES = [
  "Customer Support",
  "Become a Service Partner",
  "General Enquiry",
  "Technical Support",
];

export const ENQUIRY_STATUSES = ["new", "in_progress", "resolved", "closed"];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { _id: false }
);

const supportEnquirySchema = new mongoose.Schema(
  {
    enquiryCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },
    enquiryType: {
      type: String,
      required: true,
      enum: ENQUIRY_TYPES,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 180,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: "new",
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

supportEnquirySchema.index({ status: 1, enquiryType: 1, createdAt: -1 });

const SupportEnquiry = mongoose.model("SupportEnquiry", supportEnquirySchema);

export default SupportEnquiry;
