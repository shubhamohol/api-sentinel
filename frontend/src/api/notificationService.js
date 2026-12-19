
import api from "./client";

// Fetch notifications with optional filters
export async function getNotifications(filters = {}) {
  const response = await api.get("/notifications", {
    params: filters,
  });

  return response.data;
}

// Mark one notification as read
export async function markNotificationRead(id) {
  const response = await api.patch(
    `/notifications/${id}/read`
  );

  return response.data;
}

// Mark all notifications as read
export async function markAllNotificationsRead() {
  const response = await api.patch(
    "/notifications/read-all"
  );

  return response.data;
}
