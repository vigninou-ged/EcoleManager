import apiClient from "./client";
import type { ScheduleSlot, CreateScheduleSlotRequest } from "./types/academic";
import { scheduleSlots } from "@/data/academicMockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let mockSlots = [...scheduleSlots];

export const schedulesApi = {
  async getByClass(classId: string): Promise<ScheduleSlot[]> {
    if (USE_MOCK) return mockSlots.filter(s => s.class_id === classId);
    const res = await apiClient.get<{ results?: ScheduleSlot[] }>("/schedules/", { class_id: classId });
    return (res as any).results ?? (res as unknown as ScheduleSlot[]);
  },

  async getByTeacher(teacherId: string): Promise<ScheduleSlot[]> {
    if (USE_MOCK) return mockSlots.filter(s => s.teacher_id === teacherId);
    const res = await apiClient.get<{ results?: ScheduleSlot[] }>("/schedules/", { teacher_id: teacherId });
    return (res as any).results ?? (res as unknown as ScheduleSlot[]);
  },

  async getAll(): Promise<ScheduleSlot[]> {
    if (USE_MOCK) return mockSlots;
    const res = await apiClient.get<{ results?: ScheduleSlot[] }>("/schedules/");
    return (res as any).results ?? (res as unknown as ScheduleSlot[]);
  },

  async create(data: CreateScheduleSlotRequest): Promise<ScheduleSlot> {
    if (USE_MOCK) {
      // We'd need to resolve names from IDs — simplified for mock
      const slot: ScheduleSlot = {
        id: `sc${Date.now()}`,
        ...data,
        subject_name: "",
        teacher_name: "",
        class_name: "",
      };
      mockSlots.push(slot);
      return slot;
    }
    return apiClient.post<ScheduleSlot>("/schedules/", data);
  },

  async update(id: string, data: Partial<CreateScheduleSlotRequest>): Promise<ScheduleSlot> {
    if (USE_MOCK) {
      mockSlots = mockSlots.map(s => s.id === id ? { ...s, ...data } as ScheduleSlot : s);
      return mockSlots.find(s => s.id === id)!;
    }
    return apiClient.put<ScheduleSlot>(`/schedules/${id}/`, data);
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      mockSlots = mockSlots.filter(s => s.id !== id);
      return;
    }
    return apiClient.delete(`/schedules/${id}/`);
  },
};
