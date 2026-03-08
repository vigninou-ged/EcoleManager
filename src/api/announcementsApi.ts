import apiClient from "./client";
import type { Announcement, PaginatedResponse } from "./types";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

const mockAnnouncements: Announcement[] = [
  {
    id: "ann1",
    title: "Rentrée scolaire 2025-2026",
    content: "La rentrée scolaire est prévue le 1er septembre 2025. Tous les élèves sont attendus à 8h00.",
    author_id: "u1",
    author_name: "Directeur",
    created_at: "2025-08-25",
    target_roles: ["directeur", "enseignant", "parent", "eleve"],
  },
  {
    id: "ann2",
    title: "Conseil de classe T1",
    content: "Les conseils de classe du premier trimestre auront lieu du 15 au 20 décembre 2025.",
    author_id: "u1",
    author_name: "Directeur",
    created_at: "2025-12-01",
    target_roles: ["directeur", "enseignant"],
  },
];

export const announcementsApi = {
  async getAll(): Promise<Announcement[]> {
    if (USE_MOCK) return mockAnnouncements;
    const response = await apiClient.get<PaginatedResponse<Announcement>>("/announcements/");
    return response.results ?? (response as unknown as Announcement[]);
  },

  async create(data: Omit<Announcement, "id" | "created_at" | "author_name">): Promise<Announcement> {
    return apiClient.post<Announcement>("/announcements/", data);
  },

  async update(id: string, data: Partial<Announcement>): Promise<Announcement> {
    return apiClient.put<Announcement>(`/announcements/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    return apiClient.delete(`/announcements/${id}/`);
  },
};
