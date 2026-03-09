/**
 * Tests automatisés d'isolation multi-tenant - useTenantData
 * 
 * 🔒 SÉCURITÉ CRITIQUE: Ces tests garantissent que les données
 * ne peuvent jamais fuiter entre les établissements scolaires.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTenantData } from './useTenantData';

// Mock du contexte SchoolContext
const mockSchoolContext = vi.hoisted(() => ({
  currentSchool: null,
  schools: [],
  setCurrentSchool: vi.fn()
}));

vi.mock('@/contexts/SchoolContext', () => ({
  useSchool: () => mockSchoolContext
}));

describe('useTenantData - Isolation Multi-Tenant', () => {
  beforeEach(() => {
    // Reset du mock avant chaque test
    mockSchoolContext.currentSchool = null;
    vi.clearAllMocks();
  });

  describe('🔒 Critère de Sécurité #1: Isolation des données par école', () => {
    it('retourne uniquement les données du Lycée Excellence (sch1)', () => {
      // Simuler la sélection du Lycée Excellence
      mockSchoolContext.currentSchool = {
        id: 'sch1',
        name: 'Lycée Excellence',
        code: 'LYC-EXC',
        city: 'Dakar'
      };

      const { result } = renderHook(() => useTenantData());
      const { students, teachers, classes } = result.current;

      // Vérifier que seules les données du Lycée Excellence sont retournées
      expect(students).toHaveLength(5);
      expect(students.every(s => s.id.includes('sch1'))).toBe(true);
      expect(students.map(s => s.name)).toEqual([
        'Aminata Diallo',
        'Moussa Traoré', 
        'Sophie Martin',
        'Youssef Benali',
        'Léa Dupont'
      ]);

      expect(teachers).toHaveLength(3);
      expect(teachers.every(t => t.id.includes('sch1'))).toBe(true);
      expect(classes).toEqual(['6ème A', '6ème B', '5ème A']);
    });

    it('retourne uniquement les données du Collège Mariama Bâ (sch2)', () => {
      // Simuler la sélection du Collège Mariama Bâ
      mockSchoolContext.currentSchool = {
        id: 'sch2',
        name: 'Collège Mariama Bâ',
        code: 'COL-MB',
        city: 'Thiès'
      };

      const { result } = renderHook(() => useTenantData());
      const { students, teachers, classes } = result.current;

      // Vérifier l'isolation stricte pour le Collège Mariama Bâ
      expect(students).toHaveLength(3);
      expect(students.every(s => s.id.includes('sch2'))).toBe(true);
      expect(students.map(s => s.name)).toEqual([
        'Fatima Kone',
        'Omar Ba',
        'Ndeye Sow'
      ]);

      expect(teachers).toHaveLength(2);
      expect(teachers.every(t => t.id.includes('sch2'))).toBe(true);
      expect(classes).toEqual(['4ème A', '3ème B']);
    });

    it('retourne uniquement les données de l\'École Primaire Liberté (sch3)', () => {
      // Simuler la sélection de l'École Primaire Liberté
      mockSchoolContext.currentSchool = {
        id: 'sch3',
        name: 'École Primaire Liberté',
        code: 'EPL-LIB',
        city: 'Saint-Louis'
      };

      const { result } = renderHook(() => useTenantData());
      const { students, teachers, classes } = result.current;

      // Vérifier l'isolation stricte pour l'École Primaire
      expect(students).toHaveLength(2);
      expect(students.every(s => s.id.includes('sch3'))).toBe(true);
      expect(students.map(s => s.name)).toEqual([
        'Modou Diouf',
        'Awa Thiam'
      ]);

      expect(teachers).toHaveLength(2);
      expect(teachers.every(t => t.id.includes('sch3'))).toBe(true);
      expect(classes).toEqual(['CM2', 'CM1']);
    });
  });

  describe('🔒 Critère de Sécurité #2: Zéro fuite de données entre tenants', () => {
    it('les données du Lycée Excellence ne contiennent jamais de données d\'autres écoles', () => {
      mockSchoolContext.currentSchool = { id: 'sch1', name: 'Lycée Excellence' };
      const { result } = renderHook(() => useTenantData());
      const { students, teachers, grades, absences } = result.current;

      // Vérifier qu'aucune donnée des autres écoles n'est présente
      expect(students.some(s => s.id.includes('sch2'))).toBe(false);
      expect(students.some(s => s.id.includes('sch3'))).toBe(false);
      expect(teachers.some(t => t.id.includes('sch2'))).toBe(false);
      expect(teachers.some(t => t.id.includes('sch3'))).toBe(false);
      expect(grades.some(g => g.id.includes('sch2'))).toBe(false);
      expect(absences.some(a => a.id.includes('sch2'))).toBe(false);
    });

    it('les données du Collège ne contiennent jamais de données d\'autres écoles', () => {
      mockSchoolContext.currentSchool = { id: 'sch2', name: 'Collège Mariama Bâ' };
      const { result } = renderHook(() => useTenantData());
      const { students, teachers, grades, absences } = result.current;

      // Vérifier l'étanchéité totale
      expect(students.some(s => s.id.includes('sch1'))).toBe(false);
      expect(students.some(s => s.id.includes('sch3'))).toBe(false);
      expect(teachers.some(t => t.id.includes('sch1'))).toBe(false);
      expect(teachers.some(t => t.id.includes('sch3'))).toBe(false);
      expect(grades.some(g => g.id.includes('sch1'))).toBe(false);
      expect(absences.some(a => a.id.includes('sch1'))).toBe(false);
    });
  });

  describe('🔒 Critère de Sécurité #3: Gestion des états invalides', () => {
    it('retourne des données vides si aucune école n\'est sélectionnée', () => {
      mockSchoolContext.currentSchool = null;

      const { result } = renderHook(() => useTenantData());
      const { students, teachers, grades, classes } = result.current;

      // Toutes les données doivent être vides
      expect(students).toHaveLength(0);
      expect(teachers).toHaveLength(0);
      expect(grades).toHaveLength(0);
      expect(classes).toHaveLength(0);
    });

    it('retourne des données vides pour un ID d\'école inexistant', () => {
      mockSchoolContext.currentSchool = {
        id: 'inexistant',
        name: 'École Inexistante'
      };

      const { result } = renderHook(() => useTenantData());
      const { students, teachers, grades, classes } = result.current;

      // Aucune donnée ne doit être retournée
      expect(students).toHaveLength(0);
      expect(teachers).toHaveLength(0);
      expect(grades).toHaveLength(0);
      expect(classes).toHaveLength(0);
    });
  });

  describe('🔒 Critère de Sécurité #4: Fonctions helper sécurisées', () => {
    it('getStudentAverage ne calcule que pour les élèves du tenant actif', () => {
      mockSchoolContext.currentSchool = { id: 'sch1', name: 'Lycée Excellence' };
      const { result } = renderHook(() => useTenantData());
      const { getStudentAverage } = result.current;

      // Tester avec un élève du Lycée Excellence
      const average1 = getStudentAverage('st1-sch1', 1);
      expect(average1).toBeGreaterThan(0); // Doit avoir une moyenne

      // Tester avec un élève d'une autre école - ne doit rien retourner
      const average2 = getStudentAverage('st1-sch2', 1);
      expect(average2).toBe(0); // Pas de données = moyenne 0
    });

    it('les évaluations sont filtrées par tenant basé sur les student_ids', () => {
      mockSchoolContext.currentSchool = { id: 'sch1', name: 'Lycée Excellence' };
      const { result } = renderHook(() => useTenantData());
      const { evaluations, students } = result.current;

      const studentIds = students.map(s => s.id);
      
      // Toutes les évaluations doivent correspondre aux élèves du tenant
      evaluations.forEach(evaluation => {
        expect(studentIds).toContain(evaluation.student_id);
      });
    });

    it('les délibérations sont filtrées par tenant basé sur les classes', () => {
      mockSchoolContext.currentSchool = { id: 'sch2', name: 'Collège Mariama Bâ' };
      const { result } = renderHook(() => useTenantData());
      const { deliberations, classes } = result.current;

      // Toutes les délibérations doivent correspondre aux classes du tenant
      deliberations.forEach(deliberation => {
        expect(classes).toContain(deliberation.class_name);
      });
    });
  });

  describe('🔒 Critère de Sécurité #5: Logging de sécurité', () => {
    it('log les warnings appropriés pour les états non sécurisés', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      mockSchoolContext.currentSchool = null;
      renderHook(() => useTenantData());

      expect(consoleSpy).toHaveBeenCalledWith('🔒 No current school selected - returning empty data sets');
      
      consoleSpy.mockRestore();
    });

    it('log les informations de tenant lors du chargement des données', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      mockSchoolContext.currentSchool = { id: 'sch1', name: 'Lycée Excellence' };
      renderHook(() => useTenantData());

      expect(consoleSpy).toHaveBeenCalledWith('🔒 Tenant data loaded for school: Lycée Excellence (sch1)');
      
      consoleSpy.mockRestore();
    });
  });
});