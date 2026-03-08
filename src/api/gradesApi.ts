import apiClient from "./client";
import type { Grade, CreateGradeRequest, PaginatedResponse } from "./types";
import { grades as mockGrades } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

// NOTE: The backend uses /evaluations/ not /grades/. The Grade type maps to Evaluation on backend.
export const gradesApi = {
  async getAll(params?: { student_id?: string; subject_id?: string; term?: string }): Promise<Grade[]> {
    if (USE_MOCK) {
      let result = mockGrades.map(g => ({
        id: g.id,
        student_id: g.studentId,
        subject_id: g.subjectId,
        grade: g.grade,
        term: g.term,
        created_at: g.createdAt,
      }));
      if (params?.student_id) result = result.filter(g => g.student_id === params.student_id);
      if (params?.subject_id && params.subject_id !== "all") result = result.filter(g => g.subject_id === params.subject_id);
      if (params?.term && params.term !== "all") result = result.filter(g => g.term === parseInt(params.term!));
      return result;
    }
    const response = await apiClient.get<PaginatedResponse<Grade>>("/evaluations/", params as Record<string, string>);
    return response.results ?? (response as unknown as Grade[]);
  },

  async getByStudent(studentId: string, term?: number): Promise<Grade[]> {
    const params: Record<string, string> = { student_id: studentId };
    if (term) params.term = String(term);
    return this.getAll(params);
  },

  async create(data: CreateGradeRequest): Promise<Grade> {
    if (USE_MOCK) {
      const newGrade: Grade = {
        id: `g_new_${Date.now()}`,
        student_id: data.student_id,
        subject_id: data.subject_id,
        grade: data.grade,
        term: data.term,
        created_at: new Date().toISOString().split("T")[0],
      };
      return newGrade;
    }
    return apiClient.post<Grade>("/evaluations/", data);
  },

  async update(id: string, data: Partial<CreateGradeRequest>): Promise<Grade> {
    return apiClient.put<Grade>(`/evaluations/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    return apiClient.delete(`/evaluations/${id}/`);
  },
};
