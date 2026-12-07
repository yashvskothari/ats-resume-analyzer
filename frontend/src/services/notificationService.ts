import { api } from "./api";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const { data } = await api.get("/api/v1/notifications");
  return data.data as NotificationItem[];
}
export async function markNotificationRead(id: string): Promise<void> {
  await api.patch(`/api/v1/notifications/${id}/read`);
}
export async function markAllNotificationsRead(): Promise<void> {
  await api.patch("/api/v1/notifications/read-all");
}
