import apiClient from "./client";
import type { Notification, PaginatedResponse } from "./types";
import { notifications as mockNotifications } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

export const notificationsApi = {
  async getByParent(parentId: string): Promise<Notification[]> {
    if (USE_MOCK) {
      return mockNotifications
        .filter(n => n.parentId === parentId)
        .map(n => ({
          id: n.id,
          parent_id: n.parentId,
          message: n.message,
          type: n.type,
          read: n.read,
          created_at: n.createdAt,
        }));
    }
    const response = await apiClient.get<PaginatedResponse<Notification>>("/notifications/", { parent_id: parentId });
    return response.results ?? (response as unknown as Notification[]);
  },

  async markAsRead(id: string): Promise<Notification> {
    if (USE_MOCK) {
      const n = mockNotifications.find(n => n.id === id);
      if (!n) throw new Error("Notification non trouvée");
      return { id: n.id, parent_id: n.parentId, message: n.message, type: n.type, read: true, created_at: n.createdAt };
    }
    return apiClient.patch<Notification>(`/notifications/${id}/`, { read: true });
  },
};
