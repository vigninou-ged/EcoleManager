/**
 * ⚠️ DONNÉES DÉPRÉCIÉES - REDIRECTION TENANT
 * 
 * Ce fichier ne doit plus être utilisé directement pour éviter les fuites de données.
 * Utilisez le hook `useTenantData()` pour accéder aux données filtrées par école.
 * 
 * Migration automatique en cours...
 */

import type { SubjectWithCoef, Evaluation } from "@/lib/academicEngine";

console.warn("⚠️ DEPRECATED: Direct import of mockData.ts detected. Use useTenantData() hook instead for tenant-filtered data.");

export interface Student {
  id: string;
  name: string;
  class: string;
  parentId: string;
  parentName: string;
  email: string;
  avatar?: string;
}

export interface Subject {
  id: string;
  name: string;
  coefficient: number;
  teacher_id: string;
  class_name: string;
}

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  grade: number;
  term: 1 | 2 | 3;
  createdAt: string;
}

export interface Absence {
  id: string;
  studentId: string;
  date: string;
  reason: string;
}


export interface Teacher {
  id: string;
  name: string;
  email: string;
  subject: string;
  classes: string[];
}

export interface Notification {
  id: string;
  parentId: string;
  message: string;
  type: "absence" | "grade" | "bulletin";
  read: boolean;
  createdAt: string;
}

export const subjects: Subject[] = [
  { id: "s1", name: "Mathématiques", coefficient: 5, teacher_id: "t1", class_name: "6ème A" },
  { id: "s2", name: "Français", coefficient: 4, teacher_id: "t2", class_name: "6ème A" },
  { id: "s3", name: "Sciences", coefficient: 3, teacher_id: "t3", class_name: "6ème B" },
  { id: "s4", name: "Histoire-Géo", coefficient: 2, teacher_id: "t4", class_name: "6ème A" },
  { id: "s5", name: "Anglais", coefficient: 3, teacher_id: "t5", class_name: "5ème A" },
  { id: "s6", name: "Physique-Chimie", coefficient: 3, teacher_id: "t3", class_name: "4ème A" },
];

export const students: Student[] = [
  { id: "st1", name: "Aminata Diallo", class: "6ème A", parentId: "p1", parentName: "Fatou Diallo", email: "aminata@ecole.fr" },
  { id: "st2", name: "Moussa Traoré", class: "6ème A", parentId: "p2", parentName: "Ibrahim Traoré", email: "moussa@ecole.fr" },
  { id: "st3", name: "Sophie Martin", class: "6ème B", parentId: "p3", parentName: "Claire Martin", email: "sophie@ecole.fr" },
  { id: "st4", name: "Youssef Benali", class: "5ème A", parentId: "p4", parentName: "Hassan Benali", email: "youssef@ecole.fr" },
  { id: "st5", name: "Léa Dupont", class: "5ème A", parentId: "p5", parentName: "Marie Dupont", email: "lea@ecole.fr" },
  { id: "st6", name: "Oumar Sy", class: "5ème B", parentId: "p6", parentName: "Aïssatou Sy", email: "oumar@ecole.fr" },
  { id: "st7", name: "Chloé Bernard", class: "4ème A", parentId: "p7", parentName: "Pierre Bernard", email: "chloe@ecole.fr" },
  { id: "st8", name: "Karim Haddad", class: "4ème A", parentId: "p8", parentName: "Nadia Haddad", email: "karim@ecole.fr" },
];

export const teachers: Teacher[] = [
  { id: "t1", name: "M. Leclerc", email: "leclerc@ecole.fr", subject: "Mathématiques", classes: ["6ème A", "6ème B", "5ème A"] },
  { id: "t2", name: "Mme Dubois", email: "dubois@ecole.fr", subject: "Français", classes: ["6ème A", "5ème A", "5ème B"] },
  { id: "t3", name: "M. Petit", email: "petit@ecole.fr", subject: "Sciences", classes: ["6ème B", "5ème B", "4ème A"] },
  { id: "t4", name: "Mme Moreau", email: "moreau@ecole.fr", subject: "Histoire-Géo", classes: ["6ème A", "4ème A"] },
  { id: "t5", name: "M. Garcia", email: "garcia@ecole.fr", subject: "Anglais", classes: ["5ème A", "5ème B", "4ème A"] },
];

export const grades: Grade[] = [
  // Aminata - 6ème A
  { id: "g1", studentId: "st1", subjectId: "s1", grade: 15, term: 1, createdAt: "2025-10-15" },
  { id: "g2", studentId: "st1", subjectId: "s2", grade: 17, term: 1, createdAt: "2025-10-20" },
  { id: "g3", studentId: "st1", subjectId: "s3", grade: 14, term: 1, createdAt: "2025-10-25" },
  { id: "g4", studentId: "st1", subjectId: "s4", grade: 16, term: 1, createdAt: "2025-11-01" },
  { id: "g5", studentId: "st1", subjectId: "s1", grade: 16, term: 2, createdAt: "2026-01-15" },
  { id: "g6", studentId: "st1", subjectId: "s2", grade: 18, term: 2, createdAt: "2026-01-20" },
  { id: "g7", studentId: "st1", subjectId: "s3", grade: 15, term: 2, createdAt: "2026-01-25" },
  { id: "g8", studentId: "st1", subjectId: "s1", grade: 17, term: 3, createdAt: "2026-04-15" },
  // Moussa
  { id: "g9", studentId: "st2", subjectId: "s1", grade: 12, term: 1, createdAt: "2025-10-15" },
  { id: "g10", studentId: "st2", subjectId: "s2", grade: 10, term: 1, createdAt: "2025-10-20" },
  { id: "g11", studentId: "st2", subjectId: "s3", grade: 13, term: 1, createdAt: "2025-10-25" },
  { id: "g12", studentId: "st2", subjectId: "s1", grade: 14, term: 2, createdAt: "2026-01-15" },
  { id: "g13", studentId: "st2", subjectId: "s2", grade: 11, term: 2, createdAt: "2026-01-20" },
  // Sophie
  { id: "g14", studentId: "st3", subjectId: "s1", grade: 18, term: 1, createdAt: "2025-10-15" },
  { id: "g15", studentId: "st3", subjectId: "s2", grade: 16, term: 1, createdAt: "2025-10-20" },
  { id: "g16", studentId: "st3", subjectId: "s3", grade: 19, term: 1, createdAt: "2025-10-25" },
  { id: "g17", studentId: "st3", subjectId: "s1", grade: 17, term: 2, createdAt: "2026-01-15" },
  // Youssef
  { id: "g18", studentId: "st4", subjectId: "s1", grade: 11, term: 1, createdAt: "2025-10-15" },
  { id: "g19", studentId: "st4", subjectId: "s2", grade: 13, term: 1, createdAt: "2025-10-20" },
  { id: "g20", studentId: "st4", subjectId: "s5", grade: 15, term: 1, createdAt: "2025-10-25" },
  { id: "g21", studentId: "st4", subjectId: "s1", grade: 13, term: 2, createdAt: "2026-01-15" },
  // Léa
  { id: "g22", studentId: "st5", subjectId: "s1", grade: 16, term: 1, createdAt: "2025-10-15" },
  { id: "g23", studentId: "st5", subjectId: "s2", grade: 14, term: 1, createdAt: "2025-10-20" },
  { id: "g24", studentId: "st5", subjectId: "s5", grade: 17, term: 1, createdAt: "2025-10-25" },
  // Oumar
  { id: "g25", studentId: "st6", subjectId: "s1", grade: 9, term: 1, createdAt: "2025-10-15" },
  { id: "g26", studentId: "st6", subjectId: "s2", grade: 11, term: 1, createdAt: "2025-10-20" },
  // Chloé
  { id: "g27", studentId: "st7", subjectId: "s1", grade: 14, term: 1, createdAt: "2025-10-15" },
  { id: "g28", studentId: "st7", subjectId: "s6", grade: 16, term: 1, createdAt: "2025-10-20" },
  // Karim
  { id: "g29", studentId: "st8", subjectId: "s1", grade: 13, term: 1, createdAt: "2025-10-15" },
  { id: "g30", studentId: "st8", subjectId: "s6", grade: 12, term: 1, createdAt: "2025-10-20" },
];

export const absences: Absence[] = [
  { id: "a1", studentId: "st1", date: "2025-11-05", reason: "Maladie" },
  { id: "a2", studentId: "st2", date: "2025-11-10", reason: "Rendez-vous médical" },
  { id: "a3", studentId: "st2", date: "2025-12-01", reason: "Familial" },
  { id: "a4", studentId: "st4", date: "2025-11-15", reason: "Maladie" },
  { id: "a5", studentId: "st4", date: "2025-12-05", reason: "Maladie" },
  { id: "a6", studentId: "st4", date: "2026-01-10", reason: "Non justifiée" },
  { id: "a7", studentId: "st6", date: "2025-11-20", reason: "Maladie" },
  { id: "a8", studentId: "st6", date: "2025-12-10", reason: "Familial" },
  { id: "a9", studentId: "st6", date: "2026-01-05", reason: "Non justifiée" },
  { id: "a10", studentId: "st6", date: "2026-02-01", reason: "Maladie" },
  { id: "a11", studentId: "st7", date: "2026-01-20", reason: "Rendez-vous médical" },
  { id: "a12", studentId: "st8", date: "2025-12-15", reason: "Familial" },
];


export const notifications: Notification[] = [
  { id: "n1", parentId: "p1", message: "Votre enfant Aminata a été absent(e) le 05/11/2025.", type: "absence", read: false, createdAt: "2025-11-05" },
  { id: "n2", parentId: "p1", message: "Nouvelle note ajoutée en Mathématiques pour Aminata : 15/20.", type: "grade", read: true, createdAt: "2025-10-15" },
  { id: "n3", parentId: "p2", message: "Votre enfant Moussa a été absent(e) le 10/11/2025.", type: "absence", read: false, createdAt: "2025-11-10" },
  { id: "n4", parentId: "p4", message: "Votre enfant Youssef a été absent(e) le 10/01/2026 (Non justifiée).", type: "absence", read: false, createdAt: "2026-01-10" },
  { id: "n5", parentId: "p1", message: "Le bulletin du trimestre 1 est disponible pour Aminata.", type: "bulletin", read: false, createdAt: "2025-12-20" },
];

export const classes = ["6ème A", "6ème B", "5ème A", "5ème B", "4ème A"];

// ─── Evaluations (Interrogations + Devoirs) ────────────────
export const evaluations: Evaluation[] = [
  // Aminata - 6ème A - Maths
  { id: "ev1", student_id: "st1", subject_id: "s1", grade: 14, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev2", student_id: "st1", subject_id: "s1", grade: 16, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev3", student_id: "st1", subject_id: "s1", grade: 15, date: "2025-11-05", type: "interrogation", created_at: "2025-11-05T08:00:00Z", term: 1 },
  // Aminata - Français
  { id: "ev4", student_id: "st1", subject_id: "s2", grade: 17, date: "2025-10-12", type: "interrogation", created_at: "2025-10-12T08:00:00Z", term: 1 },
  { id: "ev5", student_id: "st1", subject_id: "s2", grade: 18, date: "2025-10-22", type: "devoir", created_at: "2025-10-22T08:00:00Z", term: 1 },
  // Aminata - Sciences
  { id: "ev6", student_id: "st1", subject_id: "s3", grade: 13, date: "2025-10-15", type: "interrogation", created_at: "2025-10-15T08:00:00Z", term: 1 },
  { id: "ev7", student_id: "st1", subject_id: "s3", grade: 15, date: "2025-10-28", type: "devoir", created_at: "2025-10-28T08:00:00Z", term: 1 },
  // Aminata - Histoire-Geo
  { id: "ev8", student_id: "st1", subject_id: "s4", grade: 16, date: "2025-11-02", type: "devoir", created_at: "2025-11-02T08:00:00Z", term: 1 },
  // Aminata - T2
  { id: "ev9", student_id: "st1", subject_id: "s1", grade: 16, date: "2026-01-10", type: "interrogation", created_at: "2026-01-10T08:00:00Z", term: 2 },
  { id: "ev10", student_id: "st1", subject_id: "s1", grade: 17, date: "2026-01-25", type: "devoir", created_at: "2026-01-25T08:00:00Z", term: 2 },
  { id: "ev11", student_id: "st1", subject_id: "s2", grade: 18, date: "2026-01-15", type: "devoir", created_at: "2026-01-15T08:00:00Z", term: 2 },

  // Moussa - 6ème A
  { id: "ev12", student_id: "st2", subject_id: "s1", grade: 11, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev13", student_id: "st2", subject_id: "s1", grade: 13, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev14", student_id: "st2", subject_id: "s2", grade: 10, date: "2025-10-12", type: "interrogation", created_at: "2025-10-12T08:00:00Z", term: 1 },
  { id: "ev15", student_id: "st2", subject_id: "s2", grade: 11, date: "2025-10-22", type: "devoir", created_at: "2025-10-22T08:00:00Z", term: 1 },
  { id: "ev16", student_id: "st2", subject_id: "s3", grade: 12, date: "2025-10-15", type: "interrogation", created_at: "2025-10-15T08:00:00Z", term: 1 },
  { id: "ev17", student_id: "st2", subject_id: "s3", grade: 14, date: "2025-10-28", type: "devoir", created_at: "2025-10-28T08:00:00Z", term: 1 },

  // Sophie - 6ème B
  { id: "ev18", student_id: "st3", subject_id: "s1", grade: 18, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev19", student_id: "st3", subject_id: "s1", grade: 19, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev20", student_id: "st3", subject_id: "s3", grade: 19, date: "2025-10-15", type: "interrogation", created_at: "2025-10-15T08:00:00Z", term: 1 },
  { id: "ev21", student_id: "st3", subject_id: "s3", grade: 18, date: "2025-10-28", type: "devoir", created_at: "2025-10-28T08:00:00Z", term: 1 },

  // Youssef - 5ème A
  { id: "ev22", student_id: "st4", subject_id: "s1", grade: 10, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev23", student_id: "st4", subject_id: "s1", grade: 12, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev24", student_id: "st4", subject_id: "s2", grade: 13, date: "2025-10-12", type: "interrogation", created_at: "2025-10-12T08:00:00Z", term: 1 },
  { id: "ev25", student_id: "st4", subject_id: "s5", grade: 14, date: "2025-10-15", type: "interrogation", created_at: "2025-10-15T08:00:00Z", term: 1 },
  { id: "ev26", student_id: "st4", subject_id: "s5", grade: 16, date: "2025-10-28", type: "devoir", created_at: "2025-10-28T08:00:00Z", term: 1 },

  // Léa - 5ème A
  { id: "ev27", student_id: "st5", subject_id: "s1", grade: 16, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev28", student_id: "st5", subject_id: "s1", grade: 17, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev29", student_id: "st5", subject_id: "s2", grade: 14, date: "2025-10-12", type: "interrogation", created_at: "2025-10-12T08:00:00Z", term: 1 },
  { id: "ev30", student_id: "st5", subject_id: "s5", grade: 17, date: "2025-10-15", type: "devoir", created_at: "2025-10-15T08:00:00Z", term: 1 },

  // Oumar - 5ème B
  { id: "ev31", student_id: "st6", subject_id: "s1", grade: 8, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev32", student_id: "st6", subject_id: "s1", grade: 10, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev33", student_id: "st6", subject_id: "s2", grade: 11, date: "2025-10-12", type: "interrogation", created_at: "2025-10-12T08:00:00Z", term: 1 },
  { id: "ev34", student_id: "st6", subject_id: "s2", grade: 10, date: "2025-10-22", type: "devoir", created_at: "2025-10-22T08:00:00Z", term: 1 },

  // Chloé - 4ème A
  { id: "ev35", student_id: "st7", subject_id: "s1", grade: 14, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev36", student_id: "st7", subject_id: "s1", grade: 15, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev37", student_id: "st7", subject_id: "s6", grade: 16, date: "2025-10-15", type: "interrogation", created_at: "2025-10-15T08:00:00Z", term: 1 },
  { id: "ev38", student_id: "st7", subject_id: "s6", grade: 15, date: "2025-10-28", type: "devoir", created_at: "2025-10-28T08:00:00Z", term: 1 },

  // Karim - 4ème A
  { id: "ev39", student_id: "st8", subject_id: "s1", grade: 12, date: "2025-10-10", type: "interrogation", created_at: "2025-10-10T08:00:00Z", term: 1 },
  { id: "ev40", student_id: "st8", subject_id: "s1", grade: 14, date: "2025-10-20", type: "devoir", created_at: "2025-10-20T08:00:00Z", term: 1 },
  { id: "ev41", student_id: "st8", subject_id: "s6", grade: 11, date: "2025-10-15", type: "interrogation", created_at: "2025-10-15T08:00:00Z", term: 1 },
  { id: "ev42", student_id: "st8", subject_id: "s6", grade: 13, date: "2025-10-28", type: "devoir", created_at: "2025-10-28T08:00:00Z", term: 1 },

  // Recent evaluations for testing lock
  { id: "ev43", student_id: "st1", subject_id: "s1", grade: 18, date: "2026-03-07", type: "interrogation", created_at: new Date().toISOString(), term: 3 },
];

// ─── Deliberations state ───────────────────────────────────
export interface DeliberationRecord {
  id: string;
  class_name: string;
  term: 1 | 2 | 3;
  validated: boolean;
  validated_at?: string;
}

export const deliberations: DeliberationRecord[] = [
  { id: "del1", class_name: "6ème A", term: 1, validated: true, validated_at: "2025-12-20" },
  { id: "del2", class_name: "6ème B", term: 1, validated: false },
];


// Helper functions (backward compatible)
export function getStudentGrades(studentId: string): Grade[] {
  return grades.filter(g => g.studentId === studentId);
}

export function getStudentAbsences(studentId: string): Absence[] {
  return absences.filter(a => a.studentId === studentId);
}

export function getSubjectName(subjectId: string): string {
  return subjects.find(s => s.id === subjectId)?.name || "Inconnu";
}

export function getStudentAverage(studentId: string, term?: number): number {
  const studentGrades = grades.filter(g => g.studentId === studentId && (term ? g.term === term : true));
  if (studentGrades.length === 0) return 0;
  return Math.round((studentGrades.reduce((sum, g) => sum + g.grade, 0) / studentGrades.length) * 100) / 100;
}

export function getClassStudents(className: string): Student[] {
  return students.filter(s => s.class === className);
}

// ─── New academic helpers ──────────────────────────────────
export function getStudentEvaluations(studentId: string, type?: "interrogation" | "devoir", term?: number): Evaluation[] {
  return evaluations.filter(e =>
    e.student_id === studentId &&
    (type ? e.type === type : true) &&
    (term ? e.term === term : true)
  );
}

export function getSubjectCoefficient(subjectId: string): number {
  return subjects.find(s => s.id === subjectId)?.coefficient ?? 1;
}
