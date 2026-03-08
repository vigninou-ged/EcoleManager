import apiClient from "./client";
import type { Absence, CreateAbsenceRequest, PaginatedResponse } from "./types";
import { absences as mockAbsences } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

export const attendanceApi = {
  async getAll(params?: { student_id?: string; class_name?: string }): Promise<Absence[]> {
    if (USE_MOCK) {
      let result = mockAbsences.map(a => ({
        id: a.id,
        student_id: a.studentId,
        date: a.date,
        reason: a.reason,
      }));
      if (params?.student_id) result = result.filter(a => a.student_id === params.student_id);
      return result;
    }
    const response = await apiClient.get<PaginatedResponse<Absence>>("/absences/", params as Record<string, string>);
    return response.results ?? (response as unknown as Absence[]);
  },

  async getByStudent(studentId: string): Promise<Absence[]> {
    return this.getAll({ student_id: studentId });
  },

  async create(data: CreateAbsenceRequest): Promise<Absence> {
    if (USE_MOCK) {
      const newAbsence: Absence = {
        id: `a_new_${Date.now()}`,
        student_id: data.student_id,
        date: data.date,
        reason: data.reason,
      };
      return newAbsence;
    }
    return apiClient.post<Absence>("/absences/", data);
  },

  async update(id: string, data: Partial<CreateAbsenceRequest>): Promise<Absence> {
    return apiClient.put<Absence>(`/absences/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    return apiClient.delete(`/absences/${id}/`);
  },
};
