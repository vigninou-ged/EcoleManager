import apiClient from "./client";
import type { AcademicYear, CreateAcademicYearRequest } from "./types/academic";
import { academicYears } from "@/data/academicMockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let mockData = [...academicYears];

export const academicYearsApi = {
  async getAll(): Promise<AcademicYear[]> {
    if (USE_MOCK) return mockData;
    const res = await apiClient.get<{ results?: AcademicYear[] }>("/academic-years/");
    return (res as any).results ?? (res as unknown as AcademicYear[]);
  },

  async create(data: CreateAcademicYearRequest): Promise<AcademicYear> {
    const system = data.system ?? (data.school_type === "privee" ? "trimestre" : "semestre");
    if (USE_MOCK) {
      const newYear: AcademicYear = {
        id: `ay${Date.now()}`,
        label: data.label,
        school_type: data.school_type,
        system,
        is_active: false,
        archived: false,
        created_at: new Date().toISOString(),
      };
      mockData.push(newYear);
      return newYear;
    }
    return apiClient.post<AcademicYear>("/academic-years/", { ...data, system });
  },

  async activate(id: string): Promise<AcademicYear> {
    if (USE_MOCK) {
      mockData = mockData.map(y => ({ ...y, is_active: y.id === id }));
      return mockData.find(y => y.id === id)!;
    }
    return apiClient.post<AcademicYear>(`/academic-years/${id}/activate/`, {});
  },

  async archive(id: string): Promise<AcademicYear> {
    if (USE_MOCK) {
      mockData = mockData.map(y => y.id === id ? { ...y, archived: true, is_active: false } : y);
      return mockData.find(y => y.id === id)!;
    }
    return apiClient.post<AcademicYear>(`/academic-years/${id}/archive/`, {});
  },
};
