import apiClient from "./client";
import type { Teacher, PaginatedResponse } from "./types";
import { teachers as mockTeachers } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

export const teachersApi = {
  async getAll(): Promise<Teacher[]> {
    if (USE_MOCK) {
      return mockTeachers;
    }
    const response = await apiClient.get<PaginatedResponse<Teacher>>("/teachers/");
    return response.results ?? (response as unknown as Teacher[]);
  },

  async getById(id: string): Promise<Teacher | null> {
    if (USE_MOCK) {
      return mockTeachers.find(t => t.id === id) ?? null;
    }
    return apiClient.get<Teacher>(`/teachers/${id}/`);
  },

  async create(data: Omit<Teacher, "id">): Promise<Teacher> {
    return apiClient.post<Teacher>("/teachers/", data);
  },

  async update(id: string, data: Partial<Teacher>): Promise<Teacher> {
    return apiClient.put<Teacher>(`/teachers/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    return apiClient.delete(`/teachers/${id}/`);
  },
};
