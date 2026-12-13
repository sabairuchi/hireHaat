import apiClient from "./apiClient";

export async function adminFetchCustomers(params = {}) {
  const response = await apiClient.get("/admin/customers", { params });
  return response.data?.data;
}

export async function adminFetchCustomerDetails(id) {
  const response = await apiClient.get(`/admin/customers/${id}`);
  return response.data?.data;
}

/* Reuses existing protected admin status-management endpoint */
export async function adminUpdateCustomerStatus(id, status) {
  const response = await apiClient.patch(`/admin/users/${id}/status`, {
    status,
  });
  return response.data;
}
