import { getStoredProviderDocumentBuffer } from "./providerDocumentStorage.js";

const DOCUMENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EXTENSIONS = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };

export const isProviderDocumentId = (documentId) => typeof documentId === "string" && DOCUMENT_ID.test(documentId);

export const safeDocumentMetadata = (document) => ({
  documentId: document.documentId,
  documentType: document.documentType,
  mimeType: document.mimeType,
  fileSize: document.fileSize,
  uploadedAt: document.uploadedAt,
});

export const sendProviderDocumentDownload = async (res, document, { directory } = {}) => {
  try {
    const extension = EXTENSIONS[document.mimeType];
    if (!extension) throw new Error("Unsupported stored document type.");
    const result = await getStoredProviderDocumentBuffer({ filename: document.filename, directory });
    if (result.source === "disk" && result.filePath) {
      return res.download(result.filePath, `provider-document.${extension}`, {
        headers: { "Content-Type": document.mimeType },
      }, (error) => {
        if (error && !res.headersSent) {
          return res.status(404).json({ success: false, message: "Document file not found." });
        }
        return undefined;
      });
    }
    res.setHeader("Content-Type", document.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="provider-document.${extension}"`);
    return res.status(200).send(result.buffer);
  } catch {
    return res.status(404).json({ success: false, message: "Document file not found." });
  }
};
