import mongoose from "mongoose";
import {
  ALL_ALLOWED_CURATED_SERVICES,
  CURATED_CATEGORIES,
} from "../constants/serviceCatalogue.js";

const curatedProviderSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    profileImage: {
      type: String,
      trim: true,
      default: "",
    },
    profession: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    category: {
      type: String,
      required: true,
      enum: CURATED_CATEGORIES,
    },
    services: {
      type: [String],
      default: [],
      validate: {
        validator: (items) =>
          Array.isArray(items) &&
          items.every((item) => ALL_ALLOWED_CURATED_SERVICES.includes(item)),
        message: "Services contain an unsupported service name.",
      },
    },
    experience: {
      type: Number,
      min: 0,
      max: 80,
      default: null,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 280,
      default: "",
    },
    about: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    visibility: {
      type: String,
      enum: ["published", "hidden"],
      default: "hidden",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

curatedProviderSchema.index({ visibility: 1, category: 1, createdAt: -1 });

const CuratedProvider = mongoose.model("CuratedProvider", curatedProviderSchema);

export default CuratedProvider;
