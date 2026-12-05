import multer from "multer";

export const MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024;

const DOCUMENT_TYPES = {
  pdf: { mimeType: "application/pdf" },
  jpeg: { mimeType: "image/jpeg" },
  png: { mimeType: "image/png" },
};
const ALLOWED_MIME_TYPES = new Set(Object.values(DOCUMENT_TYPES).map(({ mimeType }) => mimeType));

class DocumentUploadError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "DocumentUploadError";
    this.status = status;
  }
}

const detectDocumentType = (buffer) => {
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") return "pdf";
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpeg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  return null;
};

export const validateDocumentFile = (file) => {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new DocumentUploadError("A document file is required.");
  }
  if (file.buffer.length === 0) {
    throw new DocumentUploadError("Empty documents are not allowed.");
  }
  if (file.buffer.length > MAX_DOCUMENT_SIZE_BYTES) {
    throw new DocumentUploadError("Document must be 5 MB or smaller.", 413);
  }

  const detectedType = detectDocumentType(file.buffer);
  if (!detectedType) {
    throw new DocumentUploadError("Only PDF, JPEG, and PNG documents are allowed.", 415);
  }

  const detectedMimeType = DOCUMENT_TYPES[detectedType].mimeType;
  if (file.mimetype !== detectedMimeType) {
    throw new DocumentUploadError("Document MIME type does not match its content.", 415);
  }

  return { detectedType, mimeType: detectedMimeType, size: file.buffer.length };
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_DOCUMENT_SIZE_BYTES,
    files: 1,
    fields: 5,
    fieldSize: 10 * 1024,
    parts: 6,
  },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return callback(new DocumentUploadError("Only PDF, JPEG, and PNG documents are allowed.", 415));
    }
    return callback(null, true);
  },
});

const sendUploadError = (res, error) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ success: false, message: "Document must be 5 MB or smaller." });
    }
    return res.status(400).json({ success: false, message: "Invalid document upload." });
  }
  if (error instanceof DocumentUploadError) {
    return res.status(error.status).json({ success: false, message: error.message });
  }
  return res.status(400).json({ success: false, message: "Invalid document upload." });
};

// Attach this middleware only to future authenticated provider document routes.
export const uploadProviderDocument = (req, res, next) => {
  upload.single("document")(req, res, (uploadError) => {
    if (uploadError) return sendUploadError(res, uploadError);
    try {
      req.documentValidation = validateDocumentFile(req.file);
      return next();
    } catch (validationError) {
      return sendUploadError(res, validationError);
    }
  });
};
