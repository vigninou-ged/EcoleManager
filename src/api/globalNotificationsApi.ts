import apiClient from "./client";
import type { GlobalNotification, PaginatedResponse } from "./types";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let localNotifications: GlobalNotification[] = [
  // Parent notifications
  { id: "gn1", user_id: "p1", user_role: "parent", title: "Nouvelle note", message: "Aminata a obtenu 14/20 en Mathématiques (Interrogation T1).", type: "grade", read: false, link: "/student/st1", created_at: "2025-10-10T08:00:00Z" },
  { id: "gn2", user_id: "p1", user_role: "parent", title: "Absence enregistrée", message: "Aminata a été absent(e) le 05/11/2025. Motif : Maladie.", type: "absence", read: false, link: "/student/st1", created_at: "2025-11-05T08:00:00Z" },
  { id: "gn3", user_id: "p1", user_role: "parent", title: "Bulletin disponible", message: "Le bulletin du Trimestre 1 est disponible pour Aminata.", type: "bulletin", read: false, link: "/report/st1", created_at: "2025-12-20T10:00:00Z" },
  { id: "gn4", user_id: "p1", user_role: "parent", title: "Nouveau devoir publié", message: "Un nouveau devoir de Mathématiques a été publié pour la 6ème A.", type: "devoir", read: true, link: "/homeworks", created_at: "2025-10-20T08:00:00Z" },
  { id: "gn5", user_id: "p1", user_role: "parent", title: "Paiement en retard", message: "Le paiement des frais de scolarité du 2ème trimestre est en retard.", type: "payment", read: false, link: "/payments", created_at: "2026-01-15T08:00:00Z" },
  { id: "gn6", user_id: "p2", user_role: "parent", title: "Absence enregistrée", message: "Moussa a été absent(e) le 10/11/2025. Motif : Rendez-vous médical.", type: "absence", read: false, link: "/student/st2", created_at: "2025-11-10T08:00:00Z" },
  { id: "gn7", user_id: "p4", user_role: "parent", title: "Absence non justifiée", message: "Youssef a été absent(e) le 10/01/2026. Motif : Non justifiée.", type: "absence", read: false, link: "/student/st4", created_at: "2026-01-10T09:00:00Z" },
  // Teacher notifications
  { id: "gn8", user_id: "t1", user_role: "teacher", title: "Annonce école", message: "Réunion pédagogique prévue le 15/01/2026.", type: "announcement", read: false, created_at: "2026-01-05T08:00:00Z" },
  { id: "gn9", user_id: "t1", user_role: "teacher", title: "Délibération validée", message: "La délibération du T1 pour la 6ème A a été validée.", type: "bulletin", read: true, created_at: "2025-12-20T14:00:00Z" },
  // Admin notifications
  { id: "gn10", user_id: "admin1", user_role: "admin", title: "Nouveau paiement", message: "Paiement de 150 000 FCFA reçu pour Aminata Diallo.", type: "payment", read: false, link: "/payments", created_at: "2025-10-05T08:00:00Z" },
  { id: "gn11", user_id: "admin1", user_role: "admin", title: "Absence excessive", message: "Oumar Sy a cumulé 4 absences ce trimestre.", type: "absence", read: false, link: "/student/st6", created_at: "2026-02-01T08:00:00Z" },
  // Student notifications
  { id: "gn12", user_id: "st1", user_role: "student", title: "Nouvelle note", message: "Vous avez obtenu 18/20 en Mathématiques.", type: "grade", read: false, link: "/student/st1", created_at: "2026-03-07T08:00:00Z" },
  { id: "gn13", user_id: "st1", user_role: "student", title: "Devoir publié", message: "Un nouveau devoir de Français est disponible.", type: "devoir", read: true, created_at: "2026-01-15T08:00:00Z" },
];

export const globalNotificationsApi = {
  async getAll(params?: { user_id?: string; user_role?: string; read?: string }): Promise<GlobalNotification[]> {
    if (USE_MOCK) {
      let result = [...localNotifications];
      if (params?.user_id) result = result.filter(n => n.user_id === params.user_id);
      if (params?.user_role) result = result.filter(n => n.user_role === params.user_role);
      if (params?.read === "true") result = result.filter(n => n.read);
      if (params?.read === "false") result = result.filter(n => !n.read);
      return result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    const response = await apiClient.get<PaginatedResponse<GlobalNotification>>("/notifications/global/", params as Record<string, string>);
    return response.results ?? (response as unknown as GlobalNotification[]);
  },

  async markAsRead(id: string): Promise<GlobalNotification> {
    if (USE_MOCK) {
      const n = localNotifications.find(n => n.id === id);
      if (!n) throw new Error("Notification non trouvée");
      n.read = true;
      return { ...n };
    }
    return apiClient.patch<GlobalNotification>(`/notifications/${id}/`, { read: true });
  },

  async markAllAsRead(userId: string): Promise<void> {
    if (USE_MOCK) {
      localNotifications.forEach(n => { if (n.user_id === userId) n.read = true; });
      return;
    }
    return apiClient.post(`/notifications/mark-all-read/`, { user_id: userId });
  },

  async getUnreadCount(userId: string): Promise<number> {
    if (USE_MOCK) {
      return localNotifications.filter(n => n.user_id === userId && !n.read).length;
    }
    const response = await apiClient.get<{ count: number }>(`/notifications/unread-count/`, { user_id: userId });
    return response.count;
  },
};
