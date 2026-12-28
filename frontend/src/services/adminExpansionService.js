import apiClient from "./apiClient";

/* Support & Enquiries APIs */
export async function adminFetchEnquiries(params = {}) {
  const response = await apiClient.get("/admin/enquiries", { params });
  return response.data?.data;
}

export async function adminFetchEnquiryById(id) {
  const response = await apiClient.get(`/admin/enquiries/${id}`);
  return response.data?.data;
}

export async function adminUpdateEnquiry(id, payload) {
  const response = await apiClient.patch(`/admin/enquiries/${id}`, payload);
  return response.data;
}

/* Reports & Analytics API */
export async function adminFetchReports(params = {}) {
  const response = await apiClient.get("/admin/reports", { params });
  return response.data?.data;
}

/* Admin Profile & Security APIs */
export async function adminFetchProfile() {
  const response = await apiClient.get("/admin/profile");
  return response.data?.data;
}

export async function adminUpdateProfile(payload) {
  const response = await apiClient.put("/admin/profile", payload);
  return response.data;
}

export async function adminChangePassword(payload) {
  const response = await apiClient.put("/admin/change-password", payload);
  return response.data;
}

export async function adminFetchCommissionSettings() {
  const res = await apiClient.get("/admin/settings/commission");
  return res.data?.data;
}

export async function adminUpdateCommissionSettings(payload) {
  const res = await apiClient.put("/admin/settings/commission", payload);
  return res.data;
}

export async function adminFetchCommissionReport() {
  const res = await apiClient.get("/admin/reports/commission");
  return res.data?.data;
}
