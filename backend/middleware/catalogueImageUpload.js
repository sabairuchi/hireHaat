import multer from "multer";
import {
  MAX_CURATED_IMAGE_BYTES,
  validateCuratedImageFile,
} from "./curatedImageUpload.js";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_CURATED_IMAGE_BYTES,
    files: 1,
    fields: 15,
    fieldSize: 30 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      const err = new Error("Only JPEG, PNG, and WebP images are allowed.");
      err.status = 415;
      return callback(err);
    }
    return callback(null, true);
  },
});

export const uploadCatalogueImage = (req, res, next) => {
  upload.single("image")(req, res, (uploadError) => {
    if (uploadError) {
      if (uploadError instanceof multer.MulterError) {
        const message =
          uploadError.code === "LIMIT_FILE_SIZE"
            ? "Image must be 5 MB or smaller."
            : "Invalid image upload payload.";
        return res
          .status(uploadError.code === "LIMIT_FILE_SIZE" ? 413 : 400)
          .json({ success: false, message });
      }
      return res
        .status(uploadError.status || 400)
        .json({ success: false, message: uploadError.message });
    }

    if (!req.file) return next();

    try {
      req.validatedCatalogueImage = validateCuratedImageFile(req.file);
      return next();
    } catch (validationError) {
      return res.status(validationError.status || 400).json({
        success: false,
        message: validationError.message,
      });
    }
  });
};
