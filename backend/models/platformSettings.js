import mongoose from "mongoose";

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "default",
    },
    commissionEnabled: {
      type: Boolean,
      default: false,
    },
    // Stored in basis points (1% = 100 bps, 10.5% = 1050 bps) to avoid floating-point errors.
    // Remains null until an admin explicitly configures a rate.
    commissionRateBps: {
      type: Number,
      min: 0,
      max: 10000,
      default: null,
      validate: {
        validator: (v) => v === null || Number.isInteger(v),
        message: "commissionRateBps must be an integer between 0 and 10000.",
      },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

const PlatformSettings = mongoose.model("PlatformSettings", platformSettingsSchema);

export default PlatformSettings;
