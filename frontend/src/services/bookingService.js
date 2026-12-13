import apiClient from "./apiClient";

export function formatPaiseToInr(paise) {
  if (paise === null || paise === undefined) return null;
  return `₹${(Number(paise) / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

/* Customer Booking APIs */
export async function createCustomerBooking(payload) {
  const response = await apiClient.post("/bookings", payload);
  return response.data;
}

export async function fetchMyBookings(params = {}) {
  const response = await apiClient.get("/bookings/my", { params });
  return response.data?.data || [];
}

export async function cancelCustomerBooking(id, reason) {
  const response = await apiClient.patch(`/bookings/${id}/cancel`, { reason });
  return response.data;
}

/* Provider Booking APIs */
export async function fetchProviderBookings(params = {}) {
  const response = await apiClient.get("/bookings/provider", { params });
  return response.data?.data || [];
}

export async function updateProviderBookingStatus(id, status, note = "") {
  const response = await apiClient.patch(`/bookings/provider/${id}/status`, {
    status,
    note,
  });
  return response.data;
}

/* Admin Booking APIs */
export async function adminFetchBookings(params = {}) {
  const response = await apiClient.get("/admin/bookings", { params });
  return response.data?.data;
}

export async function adminUpdateBookingStatus(id, status, reason = "") {
  const response = await apiClient.patch(`/admin/bookings/${id}/status`, {
    status,
    reason,
  });
  return response.data;
}
