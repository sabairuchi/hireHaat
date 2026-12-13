import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCategory",
      required: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    fullDescription: {
      type: String,
      trim: true,
      maxlength: 2500,
      default: "",
    },
    image: {
      type: String,
      trim: true,
      default: "",
    },
    variants: {
      type: [String],
      default: [],
    },
    pricingType: {
      type: String,
      enum: ["fixed", "quotation"],
      default: "fixed",
    },
    basePrice: {
      type: Number,
      min: 0,
      default: null,
    },
    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },
    variantPrices: {
      type: [
        {
          _id: false,
          variantName: { type: String, trim: true, maxlength: 60, required: true },
          price: { type: Number, min: 0, required: true },
        },
      ],
      default: [],
    },
    estimatedDuration: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "",
    },
    displayOrder: {
      type: Number,
      min: 0,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ isActive: 1, category: 1, displayOrder: 1, name: 1 });

const Service = mongoose.model("Service", serviceSchema);

export default Service;
