import apiClient from "./client";
import type { Subject, PaginatedResponse } from "./types";
import { subjects as mockSubjects } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let localSubjects = [...mockSubjects];

export const subjectsApi = {
  async getAll(): Promise<Subject[]> {
    if (USE_MOCK) {
      return localSubjects.map(s => ({
        id: s.id,
        name: s.name,
        coefficient: s.coefficient,
        teacher_id: s.teacher_id,
        class_name: s.class_name,
      }));
    }
    const response = await apiClient.get<PaginatedResponse<Subject>>("/subjects/");
    return response.results ?? (response as unknown as Subject[]);
  },

  async getById(id: string): Promise<Subject | null> {
    if (USE_MOCK) {
      const s = localSubjects.find(s => s.id === id);
      return s ? { id: s.id, name: s.name, coefficient: s.coefficient, teacher_id: s.teacher_id, class_name: s.class_name } : null;
    }
    return apiClient.get<Subject>(`/subjects/${id}/`);
  },

  async getName(id: string): Promise<string> {
    if (USE_MOCK) {
      return localSubjects.find(s => s.id === id)?.name || "Inconnu";
    }
    const subject = await this.getById(id);
    return subject?.name || "Inconnu";
  },

  async create(data: Omit<Subject, "id">): Promise<Subject> {
    if (USE_MOCK) {
      const newSubject: Subject = {
        id: `s_new_${Date.now()}`,
        ...data,
      };
      localSubjects.push(newSubject as any);
      return newSubject;
    }
    return apiClient.post<Subject>("/subjects/", data);
  },

  async update(id: string, data: Partial<Subject>): Promise<Subject> {
    if (USE_MOCK) {
      const idx = localSubjects.findIndex(s => s.id === id);
      if (idx >= 0) {
        localSubjects[idx] = { ...localSubjects[idx], ...data } as any;
        return localSubjects[idx] as any;
      }
      throw new Error("Matière non trouvée");
    }
    return apiClient.put<Subject>(`/subjects/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      localSubjects = localSubjects.filter(s => s.id !== id);
      return;
    }
    return apiClient.delete(`/subjects/${id}/`);
  },
};
