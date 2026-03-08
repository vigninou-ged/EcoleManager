import apiClient from "./client";
import type { Level, ClassRoom, CreateClassRequest } from "./types/academic";
import { levels, classRooms } from "@/data/academicMockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let mockLevels = [...levels];
let mockClasses = [...classRooms];

export const levelsApi = {
  async getAllLevels(): Promise<Level[]> {
    if (USE_MOCK) return mockLevels.sort((a, b) => a.order - b.order);
    const res = await apiClient.get<{ results?: Level[] }>("/levels/");
    return (res as any).results ?? (res as unknown as Level[]);
  },

  async createLevel(data: { name: string; order: number }): Promise<Level> {
    if (USE_MOCK) {
      const lv: Level = { id: `lv${Date.now()}`, ...data };
      mockLevels.push(lv);
      return lv;
    }
    return apiClient.post<Level>("/levels/", data);
  },

  async deleteLevel(id: string): Promise<void> {
    if (USE_MOCK) {
      mockLevels = mockLevels.filter(l => l.id !== id);
      return;
    }
    return apiClient.delete(`/levels/${id}/`);
  },

  // Classes
  async getAllClasses(): Promise<ClassRoom[]> {
    if (USE_MOCK) return mockClasses;
    const res = await apiClient.get<{ results?: ClassRoom[] }>("/classes/");
    return (res as any).results ?? (res as unknown as ClassRoom[]);
  },

  async createClass(data: CreateClassRequest): Promise<ClassRoom> {
    if (USE_MOCK) {
      const level = mockLevels.find(l => l.id === data.level_id);
      const cl: ClassRoom = {
        id: `cl${Date.now()}`,
        name: data.name,
        level_id: data.level_id,
        level_name: level?.name ?? "",
        teacher_ids: data.teacher_ids ?? [],
        student_ids: data.student_ids ?? [],
        academic_year_id: "ay2",
      };
      mockClasses.push(cl);
      return cl;
    }
    return apiClient.post<ClassRoom>("/classes/", data);
  },

  async updateClass(id: string, data: Partial<CreateClassRequest>): Promise<ClassRoom> {
    if (USE_MOCK) {
      mockClasses = mockClasses.map(c => c.id === id ? { ...c, ...data } as ClassRoom : c);
      return mockClasses.find(c => c.id === id)!;
    }
    return apiClient.put<ClassRoom>(`/classes/${id}/`, data);
  },

  async deleteClass(id: string): Promise<void> {
    if (USE_MOCK) {
      mockClasses = mockClasses.filter(c => c.id !== id);
      return;
    }
    return apiClient.delete(`/classes/${id}/`);
  },
};
