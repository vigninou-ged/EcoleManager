import apiClient from "./client";
import type { DeliberationRecord, PaginatedResponse } from "./types";
import { deliberations as mockDeliberations } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let localDeliberations = [...mockDeliberations];

export const deliberationsApi = {
  async getAll(): Promise<DeliberationRecord[]> {
    if (USE_MOCK) return localDeliberations;
    const response = await apiClient.get<PaginatedResponse<DeliberationRecord>>("/deliberations/");
    return response.results ?? (response as unknown as DeliberationRecord[]);
  },

  async validate(className: string, term: number): Promise<DeliberationRecord> {
    if (USE_MOCK) {
      let record = localDeliberations.find(d => d.class_name === className && d.term === term);
      if (record) {
        record.validated = true;
        record.validated_at = new Date().toISOString();
      } else {
        record = {
          id: `del_${Date.now()}`,
          class_name: className,
          term: term as 1 | 2 | 3,
          validated: true,
          validated_at: new Date().toISOString(),
        };
        localDeliberations.push(record);
      }
      return record;
    }
    return apiClient.post<DeliberationRecord>("/deliberations/validate/", { class_name: className, term });
  },
};
