import apiClient from "./client";
import type { Evaluation, CreateEvaluationRequest, PaginatedResponse } from "./types";
import { evaluations as mockEvaluations } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let localEvaluations = [...mockEvaluations];

export const evaluationsApi = {
  async getAll(params?: { student_id?: string; subject_id?: string; term?: string; type?: string; class_name?: string }): Promise<Evaluation[]> {
    if (USE_MOCK) {
      let result: Evaluation[] = localEvaluations.map(e => ({
        id: e.id,
        student_id: e.student_id,
        subject_id: e.subject_id,
        grade: e.grade,
        date: e.date,
        type: e.type,
        created_at: e.created_at,
        term: e.term as 1 | 2 | 3,
      }));
      if (params?.student_id) result = result.filter(e => e.student_id === params.student_id);
      if (params?.subject_id && params.subject_id !== "all") result = result.filter(e => e.subject_id === params.subject_id);
      if (params?.term && params.term !== "all") result = result.filter(e => e.term === parseInt(params.term!));
      if (params?.type && params.type !== "all") result = result.filter(e => e.type === params.type);
      return result;
    }
    const response = await apiClient.get<PaginatedResponse<Evaluation>>("/evaluations/", params as Record<string, string>);
    return response.results ?? (response as unknown as Evaluation[]);
  },

  async getInterrogations(params?: { student_id?: string; subject_id?: string; term?: string }): Promise<Evaluation[]> {
    return this.getAll({ ...params, type: "interrogation" });
  },

  async getHomeworks(params?: { student_id?: string; subject_id?: string; term?: string }): Promise<Evaluation[]> {
    return this.getAll({ ...params, type: "devoir" });
  },

  async create(data: CreateEvaluationRequest): Promise<Evaluation> {
    if (USE_MOCK) {
      const newEval: Evaluation = {
        id: `ev_new_${Date.now()}`,
        ...data,
        created_at: new Date().toISOString(),
      };
      localEvaluations.push(newEval as any);
      return newEval;
    }
    return apiClient.post<Evaluation>("/evaluations/", data);
  },

  async update(id: string, data: Partial<CreateEvaluationRequest>): Promise<Evaluation> {
    if (USE_MOCK) {
      const idx = localEvaluations.findIndex(e => e.id === id);
      if (idx >= 0) {
        localEvaluations[idx] = { ...localEvaluations[idx], ...data } as any;
        return localEvaluations[idx] as any;
      }
      throw new Error("Évaluation non trouvée");
    }
    return apiClient.put<Evaluation>(`/evaluations/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      localEvaluations = localEvaluations.filter(e => e.id !== id);
      return;
    }
    return apiClient.delete(`/evaluations/${id}/`);
  },
};
