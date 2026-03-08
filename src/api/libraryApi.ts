import apiClient from "./client";
import type { LibraryResource, PaginatedResponse } from "./types";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

const mockResources: LibraryResource[] = [
  {
    id: "lib1",
    title: "Cours de Mathématiques - Chapitre 1",
    description: "Introduction aux équations du premier degré",
    file_url: "/docs/maths_ch1.pdf",
    subject_id: "s1",
    subject_name: "Mathématiques",
    uploaded_by: "M. Leclerc",
    created_at: "2025-09-15",
  },
  {
    id: "lib2",
    title: "Exercices de Français - Conjugaison",
    description: "Exercices sur les temps de l'indicatif",
    file_url: "/docs/francais_conj.pdf",
    subject_id: "s2",
    subject_name: "Français",
    uploaded_by: "Mme Dubois",
    created_at: "2025-09-20",
  },
];

export const libraryApi = {
  async getAll(params?: { subject_id?: string }): Promise<LibraryResource[]> {
    if (USE_MOCK) {
      let result = mockResources;
      if (params?.subject_id && params.subject_id !== "all") {
        result = result.filter(r => r.subject_id === params.subject_id);
      }
      return result;
    }
    const response = await apiClient.get<PaginatedResponse<LibraryResource>>("/library/", params as Record<string, string>);
    return response.results ?? (response as unknown as LibraryResource[]);
  },

  async create(data: FormData): Promise<LibraryResource> {
    // File upload needs special handling
    const token = localStorage.getItem("access_token");
    const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
    const response = await fetch(`${baseUrl}/library/`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: data,
    });
    if (!response.ok) throw new Error("Erreur lors de l'upload");
    return response.json();
  },

  async delete(id: string): Promise<void> {
    return apiClient.delete(`/library/${id}/`);
  },
};
