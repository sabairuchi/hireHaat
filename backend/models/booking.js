import mongoose from "mongoose";

export const BOOKING_STATUSES = [
  "pending",
  "accepted",
  "rejected",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
];

export const ACTIVE_SLOT_STATUSES = [
  "pending",
  "accepted",
  "confirmed",
  "in_progress",
];

const bookingAddressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: "Home" },
    houseNumber: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const priceSnapshotSchema = new mongoose.Schema(
  {
    pricingType: {
      type: String,
      enum: ["fixed", "quotation"],
      required: true,
    },
    basePricePaise: { type: Number, min: 0, default: null },
    variantTotalPaise: { type: Number, min: 0, default: 0 },
    totalAmountPaise: { type: Number, min: 0, default: null },
    currency: { type: String, enum: ["INR"], default: "INR" },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: BOOKING_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    role: { type: String, enum: ["customer", "provider", "admin", "system"], default: "system" },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
    },
    providerService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProviderService",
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
    selectedVariants: {
      type: [String],
      default: [],
    },
    serviceAddress: {
      type: bookingAddressSchema,
      required: true,
    },
    scheduledDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    scheduledTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    slotStart: {
      type: Date,
      required: true,
    },
    slotEnd: {
      type: Date,
      required: true,
    },
    pendingExpiresAt: {
      type: Date,
      default: null,
    },
    estimatedDuration: {
      type: String,
      trim: true,
      default: "",
    },
    priceSnapshot: {
      type: priceSnapshotSchema,
      required: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "pending",
    },
    paymentMethod: {
      type: String,
      enum: ["", "razorpay", "cod"],
      default: "",
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "pending", "pending_collection", "paid", "failed", "refund_pending", "refunded"],
      default: "unpaid",
    },
    paidAt: {
      type: Date,
      default: null,
    },
    customerNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    providerNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    cancellation: {
      cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      role: { type: String, enum: ["customer", "provider", "admin", ""], default: "" },
      reason: { type: String, trim: true, maxlength: 500, default: "" },
      cancelledAt: { type: Date, default: null },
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

bookingSchema.index({ provider: 1, slotStart: 1, slotEnd: 1, status: 1 });
bookingSchema.index({ customer: 1, createdAt: -1 });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
