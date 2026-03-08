import type { AcademicYear, Level, ClassRoom, ScheduleSlot } from "@/api/types/academic";

export const academicYears: AcademicYear[] = [
  { id: "ay1", label: "2024-2025", school_type: "privee", system: "trimestre", is_active: false, archived: true, created_at: "2024-09-01" },
  { id: "ay2", label: "2025-2026", school_type: "privee", system: "trimestre", is_active: true, archived: false, created_at: "2025-09-01" },
];

export const levels: Level[] = [
  { id: "lv1", name: "6ème", order: 1 },
  { id: "lv2", name: "5ème", order: 2 },
  { id: "lv3", name: "4ème", order: 3 },
  { id: "lv4", name: "3ème", order: 4 },
  { id: "lv5", name: "Seconde", order: 5 },
  { id: "lv6", name: "Première", order: 6 },
  { id: "lv7", name: "Terminale", order: 7 },
];

export const classRooms: ClassRoom[] = [
  { id: "cl1", name: "6ème A", level_id: "lv1", level_name: "6ème", teacher_ids: ["t1", "t2", "t4"], student_ids: ["st1", "st2"], academic_year_id: "ay2" },
  { id: "cl2", name: "6ème B", level_id: "lv1", level_name: "6ème", teacher_ids: ["t3"], student_ids: ["st3"], academic_year_id: "ay2" },
  { id: "cl3", name: "5ème A", level_id: "lv2", level_name: "5ème", teacher_ids: ["t1", "t2", "t5"], student_ids: ["st4", "st5"], academic_year_id: "ay2" },
  { id: "cl4", name: "5ème B", level_id: "lv2", level_name: "5ème", teacher_ids: ["t2", "t3", "t5"], student_ids: ["st6"], academic_year_id: "ay2" },
  { id: "cl5", name: "4ème A", level_id: "lv3", level_name: "4ème", teacher_ids: ["t3", "t4", "t5"], student_ids: ["st7", "st8"], academic_year_id: "ay2" },
];

export const scheduleSlots: ScheduleSlot[] = [
  // 6ème A - Lundi
  { id: "sc1", day: "lundi", start_time: "08:00", end_time: "09:00", subject_id: "s1", subject_name: "Mathématiques", teacher_id: "t1", teacher_name: "M. Leclerc", class_id: "cl1", class_name: "6ème A", room: "Salle 101" },
  { id: "sc2", day: "lundi", start_time: "09:00", end_time: "10:00", subject_id: "s2", subject_name: "Français", teacher_id: "t2", teacher_name: "Mme Dubois", class_id: "cl1", class_name: "6ème A", room: "Salle 102" },
  { id: "sc3", day: "lundi", start_time: "10:00", end_time: "11:00", subject_id: "s4", subject_name: "Histoire-Géo", teacher_id: "t4", teacher_name: "Mme Moreau", class_id: "cl1", class_name: "6ème A", room: "Salle 103" },
  // 6ème A - Mardi
  { id: "sc4", day: "mardi", start_time: "08:00", end_time: "09:00", subject_id: "s2", subject_name: "Français", teacher_id: "t2", teacher_name: "Mme Dubois", class_id: "cl1", class_name: "6ème A", room: "Salle 102" },
  { id: "sc5", day: "mardi", start_time: "09:00", end_time: "10:00", subject_id: "s1", subject_name: "Mathématiques", teacher_id: "t1", teacher_name: "M. Leclerc", class_id: "cl1", class_name: "6ème A", room: "Salle 101" },
  // 6ème A - Mercredi
  { id: "sc6", day: "mercredi", start_time: "08:00", end_time: "09:00", subject_id: "s1", subject_name: "Mathématiques", teacher_id: "t1", teacher_name: "M. Leclerc", class_id: "cl1", class_name: "6ème A", room: "Salle 101" },
  // 6ème A - Jeudi
  { id: "sc7", day: "jeudi", start_time: "08:00", end_time: "09:00", subject_id: "s4", subject_name: "Histoire-Géo", teacher_id: "t4", teacher_name: "Mme Moreau", class_id: "cl1", class_name: "6ème A", room: "Salle 103" },
  { id: "sc8", day: "jeudi", start_time: "09:00", end_time: "10:00", subject_id: "s2", subject_name: "Français", teacher_id: "t2", teacher_name: "Mme Dubois", class_id: "cl1", class_name: "6ème A", room: "Salle 102" },
  // 6ème A - Vendredi
  { id: "sc9", day: "vendredi", start_time: "08:00", end_time: "09:00", subject_id: "s1", subject_name: "Mathématiques", teacher_id: "t1", teacher_name: "M. Leclerc", class_id: "cl1", class_name: "6ème A", room: "Salle 101" },
  { id: "sc10", day: "vendredi", start_time: "09:00", end_time: "10:00", subject_id: "s4", subject_name: "Histoire-Géo", teacher_id: "t4", teacher_name: "Mme Moreau", class_id: "cl1", class_name: "6ème A", room: "Salle 103" },

  // 5ème A - Lundi
  { id: "sc11", day: "lundi", start_time: "08:00", end_time: "09:00", subject_id: "s5", subject_name: "Anglais", teacher_id: "t5", teacher_name: "M. Garcia", class_id: "cl3", class_name: "5ème A", room: "Salle 201" },
  { id: "sc12", day: "lundi", start_time: "09:00", end_time: "10:00", subject_id: "s1", subject_name: "Mathématiques", teacher_id: "t1", teacher_name: "M. Leclerc", class_id: "cl3", class_name: "5ème A", room: "Salle 101" },
  { id: "sc13", day: "lundi", start_time: "10:00", end_time: "11:00", subject_id: "s2", subject_name: "Français", teacher_id: "t2", teacher_name: "Mme Dubois", class_id: "cl3", class_name: "5ème A", room: "Salle 102" },
  // 5ème A - Mardi
  { id: "sc14", day: "mardi", start_time: "08:00", end_time: "09:00", subject_id: "s1", subject_name: "Mathématiques", teacher_id: "t1", teacher_name: "M. Leclerc", class_id: "cl3", class_name: "5ème A", room: "Salle 101" },
  { id: "sc15", day: "mardi", start_time: "09:00", end_time: "10:00", subject_id: "s5", subject_name: "Anglais", teacher_id: "t5", teacher_name: "M. Garcia", class_id: "cl3", class_name: "5ème A", room: "Salle 201" },

  // 4ème A - Lundi
  { id: "sc16", day: "lundi", start_time: "08:00", end_time: "09:00", subject_id: "s6", subject_name: "Physique-Chimie", teacher_id: "t3", teacher_name: "M. Petit", class_id: "cl5", class_name: "4ème A", room: "Labo 1" },
  { id: "sc17", day: "lundi", start_time: "09:00", end_time: "10:00", subject_id: "s5", subject_name: "Anglais", teacher_id: "t5", teacher_name: "M. Garcia", class_id: "cl5", class_name: "4ème A", room: "Salle 201" },
  { id: "sc18", day: "lundi", start_time: "10:00", end_time: "11:00", subject_id: "s4", subject_name: "Histoire-Géo", teacher_id: "t4", teacher_name: "Mme Moreau", class_id: "cl5", class_name: "4ème A", room: "Salle 103" },
];
