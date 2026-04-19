import apiClient from "./client";
import type { Notification, PaginatedResponse } from "./types";
import { notifications as mockNotifications } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

export const notificationsApi = {
  /**
   * 🔒 Récupère les notifications pour l'utilisateur courant.
   * Aligné backend Django : filtrage strict par `user_id` (et plus `parent_id`).
   * Couvre tous les rôles (parent, élève, enseignant, etc.).
   */
  async getForUser(userId: string): Promise<Notification[]> {
    if (USE_MOCK) {
      // En mock, le champ source s'appelle encore parentId — on l'utilise comme user_id.
      return mockNotifications
        .filter(n => n.parentId === userId)
        .map(n => ({
          id: n.id,
          user_id: n.parentId,
          message: n.message,
          type: n.type,
          read: n.read,
          created_at: n.createdAt,
        }));
    }
    const response = await apiClient.get<PaginatedResponse<Notification>>("/notifications/", { user_id: userId });
    return response.results ?? (response as unknown as Notification[]);
  },

  /** @deprecated Utiliser `getForUser(userId)` — alias rétrocompatible. */
  async getByParent(parentId: string): Promise<Notification[]> {
    return this.getForUser(parentId);
  },

  async markAsRead(id: string): Promise<Notification> {
    if (USE_MOCK) {
      const n = mockNotifications.find(n => n.id === id);
      if (!n) throw new Error("Notification non trouvée");
      return { id: n.id, user_id: n.parentId, message: n.message, type: n.type, read: true, created_at: n.createdAt };
    }
    return apiClient.patch<Notification>(`/notifications/${id}/`, { read: true });
  },
};
