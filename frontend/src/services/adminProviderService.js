import apiClient from "./apiClient";

export async function adminFetchProviders(params = {}) {
  const response = await apiClient.get("/admin/providers", { params });
  return response.data?.data;
}

export async function adminFetchProviderDetails(id) {
  const response = await apiClient.get(`/admin/providers/${id}`);
  return response.data?.data;
}

export async function adminUpdateProviderAccountStatus(userId, status) {
  const response = await apiClient.patch(`/admin/users/${userId}/status`, {
    status,
  });
  return response.data;
}
