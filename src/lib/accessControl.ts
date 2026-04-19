/**
 * 🔒 Access Control — Contrôles de propriété fine sur les ressources élève.
 *
 * Le filtrage tenant (école courante) est déjà assuré par useTenantData().
 * Cette couche ajoute une vérification *à l'intérieur* du tenant :
 *   - parent   → uniquement ses enfants
 *   - eleve    → uniquement son propre profil
 *   - enseignant → uniquement les élèves de ses classes affectées
 *   - directeur / censeur / secretaire / superadmin → tous (dans le tenant)
 */

import type { User } from "@/api/types";
import type { Student, Teacher } from "@/data/mockData";

export function canAccessStudent(
  user: User | null,
  student: Student | undefined,
  teachers: Teacher[]
): boolean {
  if (!user || !student) return false;

  switch (user.role) {
    case "directeur":
    case "censeur":
    case "secretaire":
    case "superadmin":
      return true;

    case "parent":
      return student.parentId === user.id || student.email === user.email
        ? true
        : student.parentName?.toLowerCase() === user.name.toLowerCase();

    case "eleve":
      // Match par email (clé fonctionnelle), fallback sur l'id si mappé
      return student.email === user.email || student.id === user.id;

    case "enseignant": {
      const teacher = teachers.find(
        (t) => t.email === user.email || t.name === user.name
      );
      if (!teacher) return false;
      return teacher.classes.includes(student.class);
    }

    case "comptable":
      // Le comptable n'a pas de raison métier d'accéder aux profils élèves.
      return false;

    default:
      return false;
  }
}
