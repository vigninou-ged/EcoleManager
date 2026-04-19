/**
 * Tenant Data Hook - Système de filtrage strict multi-tenant
 * 
 * Filtre toutes les données par l'école active pour garantir
 * l'isolation complète des données entre établissements.
 */

import { useSchool } from "@/contexts/SchoolContext";
import { evaluations, deliberations } from "@/data/mockData";
import { tenantDataMap } from "@/data/tenantFixtures";
import { auditLogger } from "@/lib/auditLogger";

const emptyResult = {
  students: [] as never[],
  teachers: [] as never[],
  subjects: [] as never[],
  grades: [] as never[],
  absences: [] as never[],
  notifications: [] as never[],
  classes: [] as string[],
  evaluations: [] as never[],
  deliberations: [] as never[],
  getStudentAverage: (_studentId: string, _term?: number): number => 0,
};

export function useTenantData() {
  const { currentSchool } = useSchool();

  if (!currentSchool) {
    console.warn("🔒 No current school selected - returning empty data sets");
    auditLogger.log("UNAUTHORIZED_ACCESS", "Tentative d'accès aux données sans école sélectionnée");
    return emptyResult;
  }

  const tenantData = tenantDataMap[currentSchool.id];

  if (!tenantData) {
    console.warn(`🔒 No tenant data found for school ${currentSchool.id} - returning empty data sets`);
    auditLogger.log("UNAUTHORIZED_ACCESS", `Tenant introuvable: ${currentSchool.id}`, {
      schoolId: currentSchool.id,
      schoolName: currentSchool.name,
    });
    return emptyResult;
  }

  console.log(`🔒 Tenant data loaded for school: ${currentSchool.name} (${currentSchool.id})`);
  auditLogger.log("TENANT_DATA_ACCESS", `Données chargées pour ${currentSchool.name}`, {
    schoolId: currentSchool.id,
    schoolName: currentSchool.name,
    metadata: {
      students: tenantData.students.length,
      teachers: tenantData.teachers.length,
      classes: tenantData.classes.length,
    },
  });

  const tenantStudentIds = tenantData.students.map(s => s.id);
  const tenantEvaluations = evaluations.filter(e =>
    tenantStudentIds.includes(e.student_id)
  );
  const tenantDeliberations = deliberations.filter(d =>
    tenantData.classes.includes(d.class_name)
  );

  return {
    ...tenantData,
    evaluations: tenantEvaluations,
    deliberations: tenantDeliberations,
    getStudentAverage: (studentId: string, term?: number) => {
      const studentGrades = tenantData.grades.filter(g => g.studentId === studentId && (term ? g.term === term : true));
      if (studentGrades.length === 0) return 0;
      return Math.round((studentGrades.reduce((sum, g) => sum + g.grade, 0) / studentGrades.length) * 100) / 100;
    }
  };
}
