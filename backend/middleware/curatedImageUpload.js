import multer from "multer";

export const MAX_CURATED_IMAGE_BYTES = 5 * 1024 * 1024;

const IMAGE_TYPES = {
  jpeg: { mimeType: "image/jpeg" },
  png: { mimeType: "image/png" },
  webp: { mimeType: "image/webp" },
};
const ALLOWED_MIMES = new Set(
  Object.values(IMAGE_TYPES).map(({ mimeType }) => mimeType)
);

class CuratedImageUploadError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "CuratedImageUploadError";
    this.status = status;
  }
}

const detectImageType = (buffer) => {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "png";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
};

export const validateCuratedImageFile = (file) => {
  if (!file || !Buffer.isBuffer(file.buffer)) return null;
  if (file.buffer.length === 0) {
    throw new CuratedImageUploadError("Empty image files are not allowed.");
  }
  if (file.buffer.length > MAX_CURATED_IMAGE_BYTES) {
    throw new CuratedImageUploadError(
      "Profile image must be 5 MB or smaller.",
      413
    );
  }
  const detectedType = detectImageType(file.buffer);
  if (!detectedType) {
    throw new CuratedImageUploadError(
      "Only JPEG, PNG, and WebP images are allowed.",
      415
    );
  }
  const expectedMime = IMAGE_TYPES[detectedType].mimeType;
  if (file.mimetype !== expectedMime) {
    throw new CuratedImageUploadError(
      "Image MIME type does not match its content.",
      415
    );
  }
  return { detectedType, mimeType: expectedMime };
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_CURATED_IMAGE_BYTES,
    files: 1,
    fields: 15,
    fieldSize: 20 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return callback(
        new CuratedImageUploadError(
          "Only JPEG, PNG, and WebP images are allowed.",
          415
        )
      );
    }
    return callback(null, true);
  },
});

export const uploadCuratedProviderImage = (req, res, next) => {
  upload.single("profileImage")(req, res, (uploadError) => {
    if (uploadError) {
      if (uploadError instanceof multer.MulterError) {
        const status = uploadError.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message =
          uploadError.code === "LIMIT_FILE_SIZE"
            ? "Profile image must be 5 MB or smaller."
            : "Invalid profile image upload.";
        return res.status(status).json({ success: false, message });
      }
      if (uploadError instanceof CuratedImageUploadError) {
        return res
          .status(uploadError.status)
          .json({ success: false, message: uploadError.message });
      }
      return res
        .status(400)
        .json({ success: false, message: "Invalid profile image upload." });
    }

    if (!req.file) return next();

    try {
      req.curatedImageValidation = validateCuratedImageFile(req.file);
      return next();
    } catch (validationError) {
      return res.status(validationError.status || 400).json({
        success: false,
        message: validationError.message,
      });
    }
  });
};
