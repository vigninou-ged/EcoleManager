/**
 * Tests automatisés d'isolation multi-tenant - TenantContext
 * 
 * 🔒 SÉCURITÉ CRITIQUE: Validation du contexte tenant et protection des composants
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { TenantProvider, useTenant, useTenantValidation } from './TenantContext';
import { ReactNode } from 'react';

// Mock du contexte SchoolContext
const mockSchoolContext = vi.hoisted(() => ({
  currentSchool: null,
  schools: [],
  setCurrentSchool: vi.fn()
}));

vi.mock('@/contexts/SchoolContext', () => ({
  useSchool: () => mockSchoolContext
}));

// Mock de localStorage pour les tests de nettoyage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

// Composant de test pour tester le HOC withTenantProtection
const TestComponent = () => <div>Contenu protégé</div>;

describe('TenantContext - Protection Multi-Tenant', () => {
  beforeEach(() => {
    mockSchoolContext.currentSchool = null;
    vi.clearAllMocks();
  });

  describe('🔒 Critère de Sécurité #1: Initialisation du contexte tenant', () => {
    it('fournit les valeurs correctes quand une école est sélectionnée', () => {
      mockSchoolContext.currentSchool = {
        id: 'sch1',
        name: 'Lycée Excellence'
      };

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      const { result } = renderHook(() => useTenant(), { wrapper });

      expect(result.current.tenantId).toBe('sch1');
      expect(result.current.isIsolationActive).toBe(true);
      expect(typeof result.current.withTenantProtection).toBe('function');
    });

    it('indique correctement l\'absence d\'école sélectionnée', () => {
      mockSchoolContext.currentSchool = null;

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      const { result } = renderHook(() => useTenant(), { wrapper });

      expect(result.current.tenantId).toBe(null);
      expect(result.current.isIsolationActive).toBe(false);
    });
  });

  describe('🔒 Critère de Sécurité #2: Protection des composants via HOC', () => {
    it('affiche le contenu quand une école est sélectionnée', () => {
      mockSchoolContext.currentSchool = {
        id: 'sch1',
        name: 'Lycée Excellence'
      };

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      const { result } = renderHook(() => useTenant(), { wrapper });
      const ProtectedTestComponent = result.current.withTenantProtection(TestComponent);

      render(<ProtectedTestComponent />);
      
      expect(screen.getByText('Contenu protégé')).toBeInTheDocument();
    });

    it('bloque l\'accès quand aucune école n\'est sélectionnée', () => {
      mockSchoolContext.currentSchool = null;

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      const { result } = renderHook(() => useTenant(), { wrapper });
      const ProtectedTestComponent = result.current.withTenantProtection(TestComponent);

      render(<ProtectedTestComponent />);
      
      expect(screen.queryByText('Contenu protégé')).not.toBeInTheDocument();
      expect(screen.getByText('Aucune école sélectionnée')).toBeInTheDocument();
      expect(screen.getByText('Veuillez sélectionner une école pour accéder aux données.')).toBeInTheDocument();
    });
  });

  describe('🔒 Critère de Sécurité #3: Nettoyage automatique du cache', () => {
    it('nettoie le localStorage lors du changement d\'école', () => {
      // Simuler des données en cache
      mockLocalStorage.getItem.mockImplementation((key) => {
        const cacheKeys = ['student_data_cache', 'teacher_data_cache', 'grades_cache'];
        return cacheKeys.includes(key) ? 'cached_data' : null;
      });

      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      // Changer d'école pour déclencher le nettoyage
      mockSchoolContext.currentSchool = {
        id: 'sch1',
        name: 'Lycée Excellence'
      };

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      render(<div>Test</div>, { wrapper });

      // Vérifier que les clés sensibles sont nettoyées
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('student_data_cache');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('teacher_data_cache');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('grades_cache');
      // Note: temp_user_data peut ne pas être appelé s'il n'y a pas de données en cache

      // Vérifier le logging de sécurité
      expect(consoleSpy).toHaveBeenCalledWith('🔒 Cleaning cached data: student_data_cache');
      expect(consoleSpy).toHaveBeenCalledWith('🔒 Cleaning cached data: teacher_data_cache');
      expect(consoleSpy).toHaveBeenCalledWith('🔒 Cleaning cached data: grades_cache');

      consoleSpy.mockRestore();
    });
  });

  describe('🔒 Critère de Sécurité #4: Validation d\'accès tenant', () => {
    it('valide correctement l\'accès pour le tenant actif', () => {
      mockSchoolContext.currentSchool = {
        id: 'sch1',
        name: 'Lycée Excellence'
      };

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      const { result } = renderHook(() => useTenantValidation(), { wrapper });

      const isValid = result.current.validateTenantAccess('sch1');
      expect(isValid).toBe(true);
      expect(result.current.currentTenantId).toBe('sch1');
    });

    it('rejette l\'accès pour un tenant différent', () => {
      mockSchoolContext.currentSchool = {
        id: 'sch1',
        name: 'Lycée Excellence'
      };

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      const { result } = renderHook(() => useTenantValidation(), { wrapper });

      const isValid = result.current.validateTenantAccess('sch2');
      expect(isValid).toBe(false);

      expect(consoleSpy).toHaveBeenCalledWith(
        '🔒 Tenant isolation violation! Attempted access to resource from tenant sch2 while logged into tenant sch1'
      );

      consoleSpy.mockRestore();
    });

    it('rejette l\'accès quand aucune école n\'est sélectionnée', () => {
      mockSchoolContext.currentSchool = null;

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const wrapper = ({ children }: { children: ReactNode }) => (
        <TenantProvider>{children}</TenantProvider>
      );

      const { result } = renderHook(() => useTenantValidation(), { wrapper });

      const isValid = result.current.validateTenantAccess('sch1');
      expect(isValid).toBe(false);
      expect(result.current.currentTenantId).toBe(null);

      expect(consoleSpy).toHaveBeenCalledWith(
        '🔒 Tenant validation failed: No school selected'
      );

      consoleSpy.mockRestore();
    });
  });

  describe('🔒 Critère de Sécurité #5: Gestion des erreurs', () => {
    it('lève une erreur si useTenant est utilisé hors du provider', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        renderHook(() => useTenant());
      }).toThrow('useTenant must be used within TenantProvider');

      consoleSpy.mockRestore();
    });
  });
});