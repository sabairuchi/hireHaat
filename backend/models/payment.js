import mongoose from "mongoose";

export const PAYMENT_STATUSES = [
  "created",
  "attempted",
  "pending_collection",
  "captured",
  "failed",
  "refund_pending",
  "refunded",
];

const refundSchema = new mongoose.Schema(
  {
    razorpayRefundId: { type: String, trim: true, default: "" },
    amountPaise: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ["", "pending", "processed", "failed"],
      default: "",
    },
    reason: { type: String, trim: true, maxlength: 500, default: "" },
    refundedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    refundedAt: { type: Date, default: null },
  },
  { _id: false }
);

const commissionSnapshotSchema = new mongoose.Schema(
  {
    commissionRateBps: { type: Number, min: 0, max: 10000, required: true },
    grossAmountPaise: { type: Number, min: 0, required: true },
    commissionAmountPaise: { type: Number, min: 0, required: true },
    providerSharePaise: { type: Number, min: 0, required: true },
    refundedAmountPaise: { type: Number, min: 0, default: 0 },
    refundedCommissionPaise: { type: Number, min: 0, default: 0 },
    netCommissionPaise: { type: Number, min: 0, required: true },
    netProviderSharePaise: { type: Number, min: 0, required: true },
    calculatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },
    paymentMethod: {
      type: String,
      enum: ["razorpay", "cod"],
      default: "razorpay",
    },
    razorpayOrderId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    razorpaySignature: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "created",
    },
    method: {
      type: String,
      trim: true,
      default: "",
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    refund: {
      type: refundSchema,
      default: () => ({}),
    },
    codCollection: {
      collectedByProvider: { type: mongoose.Schema.Types.ObjectId, ref: "Provider", default: null },
      collectedByUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      collectedAt: { type: Date, default: null },
      note: { type: String, trim: true, maxlength: 500, default: "" },
    },
    commissionSnapshot: {
      type: commissionSnapshotSchema,
      default: null,
    },
    webhookEvents: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ customer: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
