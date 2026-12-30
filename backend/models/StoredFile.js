import mongoose from "mongoose";

const storedFileSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    bucket: {
      type: String,
      required: true,
      enum: ["provider-documents", "catalogue"],
      index: true,
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    checksum: {
      type: String,
      default: "",
    },
    data: {
      type: Buffer,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

storedFileSchema.index({ bucket: 1, filename: 1 }, { unique: true });

const StoredFile =
  mongoose.models.StoredFile || mongoose.model("StoredFile", storedFileSchema);

export default StoredFile;
