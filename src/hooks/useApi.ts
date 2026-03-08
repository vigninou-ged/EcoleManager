/**
 * React Query hooks for all API services.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { studentsApi } from "@/api/studentsApi";
import { gradesApi } from "@/api/gradesApi";
import { subjectsApi } from "@/api/subjectsApi";
import { attendanceApi } from "@/api/attendanceApi";
import { teachersApi } from "@/api/teachersApi";
import { notificationsApi } from "@/api/notificationsApi";

import { announcementsApi } from "@/api/announcementsApi";
import { libraryApi } from "@/api/libraryApi";
import { evaluationsApi } from "@/api/evaluationsApi";
import { deliberationsApi } from "@/api/deliberationsApi";
import { evaluationDocsApi } from "@/api/evaluationDocsApi";
import { globalNotificationsApi } from "@/api/globalNotificationsApi";
import { paymentsApi } from "@/api/paymentsApi";
import type { CreateGradeRequest, CreateAbsenceRequest, CreateEvaluationRequest, CreateEvaluationDocumentRequest, CreatePaymentRequest, RecordPaymentRequest, Subject } from "@/api/types";
import { toast } from "sonner";

// ─── Students ────────────────────────────────────────────
export function useStudents(params?: { class_name?: string; search?: string }) {
  return useQuery({
    queryKey: ["students", params],
    queryFn: () => studentsApi.getAll(params),
  });
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: ["students", id],
    queryFn: () => studentsApi.getById(id),
    enabled: !!id,
  });
}

export function useStudentAverage(studentId: string, term?: number) {
  return useQuery({
    queryKey: ["students", studentId, "average", term],
    queryFn: () => studentsApi.getAverage(studentId, term),
    enabled: !!studentId,
  });
}

export function useStudentsByParent(parentId: string) {
  return useQuery({
    queryKey: ["students", "parent", parentId],
    queryFn: () => studentsApi.getByParent(parentId),
    enabled: !!parentId,
  });
}

// ─── Grades ──────────────────────────────────────────────
export function useGrades(params?: { student_id?: string; subject_id?: string; term?: string }) {
  return useQuery({
    queryKey: ["grades", params],
    queryFn: () => gradesApi.getAll(params),
  });
}

export function useStudentGrades(studentId: string, term?: number) {
  return useQuery({
    queryKey: ["grades", "student", studentId, term],
    queryFn: () => gradesApi.getByStudent(studentId, term),
    enabled: !!studentId,
  });
}

export function useCreateGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateGradeRequest) => gradesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grades"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success("Note ajoutée avec succès");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteGrade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gradesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grades"] });
      toast.success("Note supprimée");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

// ─── Subjects ────────────────────────────────────────────
export function useSubjects() {
  return useQuery({
    queryKey: ["subjects"],
    queryFn: () => subjectsApi.getAll(),
  });
}

export function useCreateSubject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Subject, "id">) => subjectsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Matière ajoutée");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateSubject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Subject> }) => subjectsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Matière modifiée");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteSubject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => subjectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      toast.success("Matière supprimée");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

// ─── Attendance ──────────────────────────────────────────
export function useAbsences(params?: { student_id?: string; class_name?: string }) {
  return useQuery({
    queryKey: ["absences", params],
    queryFn: () => attendanceApi.getAll(params),
  });
}

export function useStudentAbsences(studentId: string) {
  return useQuery({
    queryKey: ["absences", "student", studentId],
    queryFn: () => attendanceApi.getByStudent(studentId),
    enabled: !!studentId,
  });
}

export function useCreateAbsence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAbsenceRequest) => attendanceApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["absences"] });
      toast.success("Absence enregistrée");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

// ─── Teachers ────────────────────────────────────────────
export function useTeachers() {
  return useQuery({
    queryKey: ["teachers"],
    queryFn: () => teachersApi.getAll(),
  });
}

// ─── Notifications ───────────────────────────────────────
export function useParentNotifications(parentId: string) {
  return useQuery({
    queryKey: ["notifications", parentId],
    queryFn: () => notificationsApi.getByParent(parentId),
    enabled: !!parentId,
  });
}

// ─── Announcements ───────────────────────────────────────
export function useAnnouncements() {
  return useQuery({
    queryKey: ["announcements"],
    queryFn: () => announcementsApi.getAll(),
  });
}

// ─── Library ─────────────────────────────────────────────
export function useLibrary(params?: { subject_id?: string }) {
  return useQuery({
    queryKey: ["library", params],
    queryFn: () => libraryApi.getAll(params),
  });
}

// ─── Evaluations (Interrogations + Devoirs) ──────────────
export function useEvaluations(params?: { student_id?: string; subject_id?: string; term?: string; type?: string }) {
  return useQuery({
    queryKey: ["evaluations", params],
    queryFn: () => evaluationsApi.getAll(params),
  });
}

export function useInterrogations(params?: { student_id?: string; subject_id?: string; term?: string }) {
  return useQuery({
    queryKey: ["evaluations", "interrogation", params],
    queryFn: () => evaluationsApi.getInterrogations(params),
  });
}

export function useHomeworks(params?: { student_id?: string; subject_id?: string; term?: string }) {
  return useQuery({
    queryKey: ["evaluations", "devoir", params],
    queryFn: () => evaluationsApi.getHomeworks(params),
  });
}

export function useCreateEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateEvaluationRequest) => evaluationsApi.create(data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["evaluations"] });
      queryClient.invalidateQueries({ queryKey: ["grades"] });
      const label = variables.type === "interrogation" ? "Interrogation" : "Devoir";
      toast.success(`${label} enregistré(e) avec succès`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => evaluationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evaluations"] });
      toast.success("Évaluation supprimée");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

// ─── Evaluation Documents ────────────────────────────────
export function useEvaluationDocs(evaluationId: string) {
  return useQuery({
    queryKey: ["evaluation-docs", evaluationId],
    queryFn: () => evaluationDocsApi.getByEvaluation(evaluationId),
    enabled: !!evaluationId,
  });
}

export function useUploadEvaluationDoc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateEvaluationDocumentRequest) => evaluationDocsApi.upload(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evaluation-docs"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteEvaluationDoc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => evaluationDocsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evaluation-docs"] });
      toast.success("Document supprimé");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

// ─── Deliberations ───────────────────────────────────────
export function useDeliberations() {
  return useQuery({
    queryKey: ["deliberations"],
    queryFn: () => deliberationsApi.getAll(),
  });
}

export function useValidateDeliberation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ className, term }: { className: string; term: number }) =>
      deliberationsApi.validate(className, term),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deliberations"] });
      toast.success("Délibération validée");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

// ─── Global Notifications ────────────────────────────────
export function useGlobalNotifications(userId: string) {
  return useQuery({
    queryKey: ["global-notifications", userId],
    queryFn: () => globalNotificationsApi.getAll({ user_id: userId }),
    enabled: !!userId,
  });
}

export function useUnreadNotificationCount(userId: string) {
  return useQuery({
    queryKey: ["global-notifications", "unread-count", userId],
    queryFn: () => globalNotificationsApi.getUnreadCount(userId),
    enabled: !!userId,
    refetchInterval: 30000, // Poll every 30s
  });
}

// ─── Payments ────────────────────────────────────────────
export function usePayments(params?: { student_id?: string; status?: string; class_name?: string }) {
  return useQuery({
    queryKey: ["payments", params],
    queryFn: () => paymentsApi.getAll(params),
  });
}

export function usePaymentStats() {
  return useQuery({
    queryKey: ["payments", "stats"],
    queryFn: () => paymentsApi.getStats(),
  });
}

export function useCreatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePaymentRequest) => paymentsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      toast.success("Frais créé avec succès");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RecordPaymentRequest) => paymentsApi.recordPayment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      toast.success("Paiement enregistré");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
