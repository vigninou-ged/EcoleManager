import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { academicYearsApi } from "@/api/academicYearsApi";
import { levelsApi } from "@/api/levelsApi";
import { schedulesApi } from "@/api/schedulesApi";
import type { CreateAcademicYearRequest, CreateClassRequest, CreateScheduleSlotRequest } from "@/api/types/academic";
import { toast } from "sonner";

// ─── Academic Years ──────────────────────────────────────
export function useAcademicYears() {
  return useQuery({
    queryKey: ["academic-years"],
    queryFn: () => academicYearsApi.getAll(),
  });
}

export function useCreateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAcademicYearRequest) => academicYearsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academic-years"] }); toast.success("Année scolaire créée"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useActivateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => academicYearsApi.activate(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academic-years"] }); toast.success("Année scolaire activée"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useArchiveAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => academicYearsApi.archive(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["academic-years"] }); toast.success("Année scolaire archivée"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

// ─── Levels ──────────────────────────────────────────────
export function useLevels() {
  return useQuery({
    queryKey: ["levels"],
    queryFn: () => levelsApi.getAllLevels(),
  });
}

export function useCreateLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; order: number }) => levelsApi.createLevel(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["levels"] }); toast.success("Niveau créé"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => levelsApi.deleteLevel(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["levels"] }); toast.success("Niveau supprimé"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

// ─── Classes ─────────────────────────────────────────────
export function useClassRooms() {
  return useQuery({
    queryKey: ["classrooms"],
    queryFn: () => levelsApi.getAllClasses(),
  });
}

export function useCreateClassRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateClassRequest) => levelsApi.createClass(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["classrooms"] }); toast.success("Classe créée"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateClassRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateClassRequest> }) => levelsApi.updateClass(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["classrooms"] }); toast.success("Classe modifiée"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteClassRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => levelsApi.deleteClass(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["classrooms"] }); toast.success("Classe supprimée"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

// ─── Schedules ───────────────────────────────────────────
export function useScheduleByClass(classId: string) {
  return useQuery({
    queryKey: ["schedules", "class", classId],
    queryFn: () => schedulesApi.getByClass(classId),
    enabled: !!classId,
  });
}

export function useScheduleByTeacher(teacherId: string) {
  return useQuery({
    queryKey: ["schedules", "teacher", teacherId],
    queryFn: () => schedulesApi.getByTeacher(teacherId),
    enabled: !!teacherId,
  });
}

export function useCreateScheduleSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateScheduleSlotRequest) => schedulesApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["schedules"] }); toast.success("Créneau ajouté"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteScheduleSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => schedulesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["schedules"] }); toast.success("Créneau supprimé"); },
    onError: (e: Error) => toast.error(e.message),
  });
}
