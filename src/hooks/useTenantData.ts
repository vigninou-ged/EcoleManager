/**
 * Tenant Data Hook - Système de filtrage strict multi-tenant
 * 
 * Filtre toutes les données par l'école active pour garantir
 * l'isolation complète des données entre établissements.
 */

import { useSchool } from "@/contexts/SchoolContext";
import type { Student, Teacher, Subject, Grade, Absence, Notification, DeliberationRecord } from "@/data/mockData";
import { evaluations, deliberations } from "@/data/mockData";
import type { Evaluation } from "@/lib/academicEngine";

// Structure des données indexées par école
interface TenantDataSet {
  students: Student[];
  teachers: Teacher[];
  subjects: Subject[];
  grades: Grade[];
  absences: Absence[];
  notifications: Notification[];
  classes: string[];
}

// Données mockées par école (tenant)
const tenantDataMap: Record<string, TenantDataSet> = {
  // Lycée Excellence (Dakar)
  "sch1": {
    students: [
      { id: "st1-sch1", name: "Aminata Diallo", class: "6ème A", parentId: "p1-sch1", parentName: "Fatou Diallo", email: "aminata@lycee-excellence.sn" },
      { id: "st2-sch1", name: "Moussa Traoré", class: "6ème A", parentId: "p2-sch1", parentName: "Ibrahim Traoré", email: "moussa@lycee-excellence.sn" },
      { id: "st3-sch1", name: "Sophie Martin", class: "6ème B", parentId: "p3-sch1", parentName: "Claire Martin", email: "sophie@lycee-excellence.sn" },
      { id: "st4-sch1", name: "Youssef Benali", class: "5ème A", parentId: "p4-sch1", parentName: "Hassan Benali", email: "youssef@lycee-excellence.sn" },
      { id: "st5-sch1", name: "Léa Dupont", class: "5ème A", parentId: "p5-sch1", parentName: "Marie Dupont", email: "lea@lycee-excellence.sn" },
    ],
    teachers: [
      { id: "t1-sch1", name: "M. Leclerc", email: "leclerc@lycee-excellence.sn", subject: "Mathématiques", classes: ["6ème A", "6ème B", "5ème A"] },
      { id: "t2-sch1", name: "Mme Dubois", email: "dubois@lycee-excellence.sn", subject: "Français", classes: ["6ème A", "5ème A"] },
      { id: "t3-sch1", name: "M. Petit", email: "petit@lycee-excellence.sn", subject: "Sciences", classes: ["6ème B", "5ème A"] },
    ],
    subjects: [
      { id: "s1-sch1", name: "Mathématiques", coefficient: 5, teacher_id: "t1-sch1", class_name: "6ème A" },
      { id: "s2-sch1", name: "Français", coefficient: 4, teacher_id: "t2-sch1", class_name: "6ème A" },
      { id: "s3-sch1", name: "Sciences", coefficient: 3, teacher_id: "t3-sch1", class_name: "6ème B" },
    ],
    grades: [
      { id: "g1-sch1", studentId: "st1-sch1", subjectId: "s1-sch1", grade: 15, term: 1, createdAt: "2025-10-15" },
      { id: "g2-sch1", studentId: "st1-sch1", subjectId: "s2-sch1", grade: 17, term: 1, createdAt: "2025-10-20" },
      { id: "g3-sch1", studentId: "st2-sch1", subjectId: "s1-sch1", grade: 12, term: 1, createdAt: "2025-10-15" },
    ],
    absences: [
      { id: "a1-sch1", studentId: "st1-sch1", date: "2025-11-05", reason: "Maladie" },
      { id: "a2-sch1", studentId: "st2-sch1", date: "2025-11-10", reason: "Rendez-vous médical" },
    ],
    notifications: [
      { id: "n1-sch1", parentId: "p1-sch1", message: "Votre enfant Aminata a été absent(e) le 05/11/2025.", type: "absence", read: false, createdAt: "2025-11-05" },
    ],
    classes: ["6ème A", "6ème B", "5ème A"]
  },

  // Collège Mariama Bâ (Thiès)
  "sch2": {
    students: [
      { id: "st1-sch2", name: "Fatima Kone", class: "4ème A", parentId: "p1-sch2", parentName: "Mamadou Kone", email: "fatima@college-mariama.sn" },
      { id: "st2-sch2", name: "Omar Ba", class: "4ème A", parentId: "p2-sch2", parentName: "Aïcha Ba", email: "omar@college-mariama.sn" },
      { id: "st3-sch2", name: "Ndeye Sow", class: "3ème B", parentId: "p3-sch2", parentName: "Ibrahima Sow", email: "ndeye@college-mariama.sn" },
    ],
    teachers: [
      { id: "t1-sch2", name: "Mme Gaye", email: "gaye@college-mariama.sn", subject: "Mathématiques", classes: ["4ème A", "3ème B"] },
      { id: "t2-sch2", name: "M. Ndour", email: "ndour@college-mariama.sn", subject: "Histoire-Géo", classes: ["4ème A", "3ème B"] },
    ],
    subjects: [
      { id: "s1-sch2", name: "Mathématiques", coefficient: 5, teacher_id: "t1-sch2", class_name: "4ème A" },
      { id: "s2-sch2", name: "Histoire-Géo", coefficient: 3, teacher_id: "t2-sch2", class_name: "4ème A" },
    ],
    grades: [
      { id: "g1-sch2", studentId: "st1-sch2", subjectId: "s1-sch2", grade: 14, term: 1, createdAt: "2025-10-15" },
      { id: "g2-sch2", studentId: "st2-sch2", subjectId: "s1-sch2", grade: 16, term: 1, createdAt: "2025-10-20" },
    ],
    absences: [
      { id: "a1-sch2", studentId: "st1-sch2", date: "2025-11-08", reason: "Familial" },
    ],
    notifications: [
      { id: "n1-sch2", parentId: "p1-sch2", message: "Votre enfant Fatima a été absent(e) le 08/11/2025.", type: "absence", read: false, createdAt: "2025-11-08" },
    ],
    classes: ["4ème A", "3ème B"]
  },

  // École Primaire Liberté (Saint-Louis)
  "sch3": {
    students: [
      { id: "st1-sch3", name: "Modou Diouf", class: "CM2", parentId: "p1-sch3", parentName: "Khady Diouf", email: "modou@epl-liberte.sn" },
      { id: "st2-sch3", name: "Awa Thiam", class: "CM1", parentId: "p2-sch3", parentName: "Oumar Thiam", email: "awa@epl-liberte.sn" },
    ],
    teachers: [
      { id: "t1-sch3", name: "Mme Sarr", email: "sarr@epl-liberte.sn", subject: "Français", classes: ["CM2", "CM1"] },
      { id: "t2-sch3", name: "M. Cissé", email: "cisse@epl-liberte.sn", subject: "Mathématiques", classes: ["CM2", "CM1"] },
    ],
    subjects: [
      { id: "s1-sch3", name: "Français", coefficient: 4, teacher_id: "t1-sch3", class_name: "CM2" },
      { id: "s2-sch3", name: "Mathématiques", coefficient: 5, teacher_id: "t2-sch3", class_name: "CM2" },
    ],
    grades: [
      { id: "g1-sch3", studentId: "st1-sch3", subjectId: "s1-sch3", grade: 13, term: 1, createdAt: "2025-10-15" },
    ],
    absences: [],
    notifications: [],
    classes: ["CM2", "CM1"]
  }
};

export function useTenantData() {
  const { currentSchool } = useSchool();

  // Fonction helper par défaut
  const defaultGetStudentAverage = (studentId: string, term?: number): number => 0;

  if (!currentSchool) {
    console.warn("🔒 No current school selected - returning empty data sets");
    return {
      students: [],
      teachers: [],
      subjects: [],
      grades: [],
      absences: [],
      notifications: [],
      classes: [],
      evaluations: [],
      deliberations: [],
      getStudentAverage: defaultGetStudentAverage
    };
  }

  const tenantData = tenantDataMap[currentSchool.id];
  
  if (!tenantData) {
    console.warn(`🔒 No tenant data found for school ${currentSchool.id} - returning empty data sets`);
    return {
      students: [],
      teachers: [],
      subjects: [],
      grades: [],
      absences: [],
      notifications: [],
      classes: [],
      evaluations: [],
      deliberations: [],
      getStudentAverage: defaultGetStudentAverage
    };
  }

  console.log(`🔒 Tenant data loaded for school: ${currentSchool.name} (${currentSchool.id})`);

  // Filtrage des évaluations par tenant (basé sur les IDs d'étudiants)
  const tenantStudentIds = tenantData.students.map(s => s.id);
  const tenantEvaluations = evaluations.filter(e => 
    tenantStudentIds.includes(e.student_id)
  );

  // Filtrage des délibérations par tenant (basé sur les classes)
  const tenantDeliberations = deliberations.filter(d => 
    tenantData.classes.includes(d.class_name)
  );

  return {
    ...tenantData,
    evaluations: tenantEvaluations,
    deliberations: tenantDeliberations,
    // Helper functions utilisant les données filtrées
    getStudentAverage: (studentId: string, term?: number) => {
      const studentGrades = tenantData.grades.filter(g => g.studentId === studentId && (term ? g.term === term : true));
      if (studentGrades.length === 0) return 0;
      return Math.round((studentGrades.reduce((sum, g) => sum + g.grade, 0) / studentGrades.length) * 100) / 100;
    }
  };
}

// Helpers de compatibilité avec filtrage tenant (DEPRECATED - utiliser useTenantData directement)
export function getStudentGrades(studentId: string): Grade[] {
  console.warn("⚠️ DEPRECATED: Use useTenantData() hook instead");
  // Cette fonction ne peut pas utiliser le hook, elle sera dépréciée
  return [];
}

export function getStudentAbsences(studentId: string): Absence[] {
  console.warn("⚠️ DEPRECATED: Use useTenantData() hook instead");
  return [];
}

export function getSubjectName(subjectId: string): string {
  console.warn("⚠️ DEPRECATED: Use useTenantData() hook instead");
  return "Inconnu";
}

export function getStudentAverage(studentId: string, term?: number): number {
  console.warn("⚠️ DEPRECATED: Use useTenantData() hook instead");
  return 0;
}

export function getClassStudents(className: string): Student[] {
  console.warn("⚠️ DEPRECATED: Use useTenantData() hook instead");
  return [];
}