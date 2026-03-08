import apiClient from "./client";
import type { Student, PaginatedResponse, StudentAverage } from "./types";
import { students as mockStudents, getStudentAverage as mockGetStudentAverage } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

export const studentsApi = {
  async getAll(params?: { class_name?: string; search?: string }): Promise<Student[]> {
    if (USE_MOCK) {
      let result = mockStudents.map(s => ({
        id: s.id,
        name: s.name,
        class_name: s.class,
        parent_id: s.parentId,
        parent_name: s.parentName,
        email: s.email,
      }));
      if (params?.class_name && params.class_name !== "all") {
        result = result.filter(s => s.class_name === params.class_name);
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        result = result.filter(s => s.name.toLowerCase().includes(q));
      }
      return result;
    }
    const response = await apiClient.get<PaginatedResponse<Student>>("/students/", params as Record<string, string>);
    return response.results ?? (response as unknown as Student[]);
  },

  async getById(id: string): Promise<Student | null> {
    if (USE_MOCK) {
      const s = mockStudents.find(st => st.id === id);
      if (!s) return null;
      return {
        id: s.id,
        name: s.name,
        class_name: s.class,
        parent_id: s.parentId,
        parent_name: s.parentName,
        email: s.email,
      };
    }
    return apiClient.get<Student>(`/students/${id}/`);
  },

  async create(data: Omit<Student, "id">): Promise<Student> {
    return apiClient.post<Student>("/students/", data);
  },

  async update(id: string, data: Partial<Student>): Promise<Student> {
    return apiClient.put<Student>(`/students/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    return apiClient.delete(`/students/${id}/`);
  },

  async getAverage(studentId: string, term?: number): Promise<number> {
    if (USE_MOCK) {
      return mockGetStudentAverage(studentId, term);
    }
    const params: Record<string, string> = {};
    if (term) params.term = String(term);
    const response = await apiClient.get<StudentAverage>(`/students/${studentId}/average/`, params);
    return response.average;
  },

  async getByParent(parentId: string): Promise<Student[]> {
    if (USE_MOCK) {
      return mockStudents
        .filter(s => s.parentId === parentId)
        .map(s => ({
          id: s.id,
          name: s.name,
          class_name: s.class,
          parent_id: s.parentId,
          parent_name: s.parentName,
          email: s.email,
        }));
    }
    const response = await apiClient.get<PaginatedResponse<Student>>("/students/", { parent_id: parentId });
    return response.results ?? (response as unknown as Student[]);
  },
};
