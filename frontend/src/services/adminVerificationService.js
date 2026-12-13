import apiClient from "./apiClient";

/**
 * Fetch all provider verification applications + summary counts via
 * GET /api/admin/providers/verifications?includeAll=true
 */
export async function fetchAdminVerifications({ status = "" } = {}) {
  const params = { includeAll: "true" };
  if (status) params.status = status;
  const response = await apiClient.get("/admin/providers/verifications", {
    params,
  });
  return {
    items: Array.isArray(response.data?.data) ? response.data.data : [],
    summary: response.data?.summary || {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
    },
  };
}

/**
 * Fetch safe document metadata for a provider via
 * GET /api/admin/providers/:providerId/documents
 */
export async function fetchAdminProviderDocuments(providerId) {
  const response = await apiClient.get(
    `/admin/providers/${providerId}/documents`
  );
  return Array.isArray(response.data?.data) ? response.data.data : [];
}

/**
 * Securely download/open a provider document via
 * GET /api/admin/providers/:providerId/documents/:documentId/download
 */
export async function downloadAdminProviderDocument(providerId, documentId) {
  const response = await apiClient.get(
    `/admin/providers/${providerId}/documents/${documentId}/download`,
    { responseType: "blob" }
  );
  return response.data;
}

/**
 * Approve or reject a pending provider verification via
 * PATCH /api/admin/providers/:id/verification
 */
export async function reviewAdminProviderVerification(
  providerId,
  { status, rejectionReason = "" }
) {
  const response = await apiClient.patch(
    `/admin/providers/${providerId}/verification`,
    status === "rejected"
      ? { status, rejectionReason: rejectionReason.trim() }
      : { status }
  );
  return response.data;
}
