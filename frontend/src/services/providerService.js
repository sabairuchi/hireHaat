import apiClient from "./apiClient";

export const PROVIDER_DOCUMENT_TYPES = {
  IDENTITY_PROOF: "identity_proof",
  ADDRESS_PROOF: "address_proof",
};

export const MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

/**
 * Fetch authenticated provider profile via GET /api/provider/profile
 */
export async function fetchProviderProfile() {
  const response = await apiClient.get("/provider/profile");
  return response.data?.data;
}

/**
 * Update provider profile via PUT /api/provider/profile
 * Supported fields: fullName, phone, businessName, description, experienceYears,
 * serviceAreas, categories, services, availabilityStatus
 */
export async function updateProviderProfile(payload) {
  const body = {};
  if (payload.fullName !== undefined) body.fullName = String(payload.fullName).trim();
  if (payload.phone !== undefined) body.phone = String(payload.phone).trim();
  if (payload.businessName !== undefined) body.businessName = String(payload.businessName).trim();
  if (payload.description !== undefined) body.description = String(payload.description).trim();
  if (payload.experienceYears !== undefined) body.experienceYears = Number(payload.experienceYears);
  if (payload.serviceAreas !== undefined) body.serviceAreas = payload.serviceAreas;
  if (payload.categories !== undefined) body.categories = payload.categories;
  if (payload.services !== undefined) body.services = payload.services;
  if (payload.availabilityStatus !== undefined) body.availabilityStatus = payload.availabilityStatus;

  const response = await apiClient.put("/provider/profile", body);
  return response.data;
}

/**
 * List uploaded documents via GET /api/provider/documents
 */
export async function listProviderDocuments() {
  const response = await apiClient.get("/provider/documents");
  return response.data?.data || [];
}

/**
 * Upload or replace a provider verification document via POST /api/provider/documents
 */
export async function uploadProviderDocument({ documentType, file }) {
  const formData = new FormData();
  formData.append("documentType", documentType);
  formData.append("document", file);

  const response = await apiClient.post("/provider/documents", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
}

/**
 * Download or view an uploaded document via GET /api/provider/documents/:documentId/download
 */
export async function downloadProviderDocument(documentId) {
  const response = await apiClient.get(`/provider/documents/${documentId}/download`, {
    responseType: "blob",
  });
  return response.data;
}

/**
 * Submit provider profile and documents for review via POST /api/provider/verification/submit
 */
export async function submitProviderVerification() {
  const response = await apiClient.post("/provider/verification/submit", {});
  return response.data;
}

/* Provider Service Offerings (Option B: No price fields allowed) */
export async function listMyOfferings() {
  const response = await apiClient.get("/provider/offerings");
  return response.data?.data || [];
}

export async function createProviderOffering(formData) {
  const response = await apiClient.post("/provider/offerings", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function updateProviderOffering(id, formData) {
  const response = await apiClient.put(`/provider/offerings/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function toggleProviderOfferingStatus(id, isActive) {
  const response = await apiClient.patch(`/provider/offerings/${id}/status`, {
    isActive,
  });
  return response.data;
}
