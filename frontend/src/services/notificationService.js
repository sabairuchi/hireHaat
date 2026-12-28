import apiClient from "./apiClient";

export async function fetchNotifications(params = {}) {
  const { data } = await apiClient.get("/notifications", { params });
  return {
    items: Array.isArray(data?.data) ? data.data : [],
    unreadCount: Number(data?.unreadCount || 0),
    pagination: data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 },
  };
}

export async function fetchUnreadNotificationCount() {
  const { data } = await apiClient.get("/notifications/unread-count");
  return Number(data?.data?.unreadCount || 0);
}

export async function markNotificationRead(id) {
  const { data } = await apiClient.patch(`/notifications/${id}/read`, {});
  return data?.data;
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.patch("/notifications/read-all", {});
  return data;
}
