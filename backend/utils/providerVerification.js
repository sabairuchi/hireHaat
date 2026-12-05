import { REQUIRED_PROVIDER_DOCUMENT_TYPES } from "../models/provider.js";

export const missingRequiredDocuments = (documents = []) => {
  const documentTypes = new Set(documents.map((document) => document.documentType));
  return REQUIRED_PROVIDER_DOCUMENT_TYPES.filter((documentType) => !documentTypes.has(documentType));
};

export const hasRequiredDocuments = (documents = []) => missingRequiredDocuments(documents).length === 0;
