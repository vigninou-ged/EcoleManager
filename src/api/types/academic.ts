/**
 * Types for academic year, levels, classes hierarchy, and schedules.
 */

export type AcademicSystem = "trimestre" | "semestre";
export type SchoolType = "privee" | "publique";

export interface AcademicYear {
  id: string;
  label: string; // e.g. "2025-2026"
  school_type: SchoolType;
  system: AcademicSystem;
  is_active: boolean;
  archived: boolean;
  created_at: string;
}

export interface CreateAcademicYearRequest {
  label: string;
  school_type: SchoolType;
  system?: AcademicSystem; // auto-derived from school_type if not provided
}

export interface Level {
  id: string;
  name: string; // e.g. "6ème", "Terminale"
  order: number; // for sorting
}

export interface ClassRoom {
  id: string;
  name: string; // e.g. "6ème A"
  level_id: string;
  level_name: string;
  teacher_ids: string[];
  student_ids: string[];
  academic_year_id: string;
}

export interface CreateClassRequest {
  name: string;
  level_id: string;
  teacher_ids?: string[];
  student_ids?: string[];
}

export interface ScheduleSlot {
  id: string;
  day: "lundi" | "mardi" | "mercredi" | "jeudi" | "vendredi" | "samedi";
  start_time: string; // "08:00"
  end_time: string;   // "09:00"
  subject_id: string;
  subject_name: string;
  teacher_id: string;
  teacher_name: string;
  class_id: string;
  class_name: string;
  room: string;
}

export interface CreateScheduleSlotRequest {
  day: ScheduleSlot["day"];
  start_time: string;
  end_time: string;
  subject_id: string;
  teacher_id: string;
  class_id: string;
  room: string;
}

export const DAYS: ScheduleSlot["day"][] = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export const TIME_SLOTS = [
  "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00", "17:00",
];
