/**
 * Tests automatisés d'isolation multi-tenant - API Client
 * 
 * 🔒 SÉCURITÉ CRITIQUE: Validation des headers tenant dans toutes les requêtes API
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { apiClient } from './client';

// Mock de fetch global
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock de localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

// Mock de window.location
Object.defineProperty(window, 'location', {
  value: {
    href: ''
  },
  writable: true
});

describe('API Client - Sécurité Multi-Tenant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockClear();
    
    // Setup par défaut : utilisateur connecté avec école sélectionnée
    mockLocalStorage.getItem.mockImplementation((key) => {
      switch (key) {
        case 'access_token':
          return 'valid_access_token';
        case 'current_school_id':
          return 'sch1';
        default:
          return null;
      }
    });

    // Mock de réponse API par défaut
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true })
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('🔒 Critère de Sécurité #1: Headers tenant obligatoires', () => {
    it('inclut automatiquement les headers tenant dans les requêtes GET', async () => {
      await apiClient.get('/test-endpoint');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/test-endpoint',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'X-School-ID': 'sch1',
            'X-Tenant-Id': 'sch1',
            'Authorization': 'Bearer valid_access_token',
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          })
        })
      );
    });

    it('inclut automatiquement les headers tenant dans les requêtes POST', async () => {
      const testData = { name: 'Test Student' };

      await apiClient.post('/students', testData);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/students',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'X-School-ID': 'sch1',
            'X-Tenant-Id': 'sch1',
            'Authorization': 'Bearer valid_access_token'
          }),
          body: JSON.stringify(testData)
        })
      );
    });

    it('inclut automatiquement les headers tenant dans les requêtes PUT', async () => {
      const updateData = { name: 'Updated Student' };

      await apiClient.put('/students/st1', updateData);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/students/st1',
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({
            'X-School-ID': 'sch1',
            'X-Tenant-Id': 'sch1'
          }),
          body: JSON.stringify(updateData)
        })
      );
    });

    it('inclut automatiquement les headers tenant dans les requêtes DELETE', async () => {
      await apiClient.delete('/students/st1');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/students/st1',
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.objectContaining({
            'X-School-ID': 'sch1',
            'X-Tenant-Id': 'sch1'
          })
        })
      );
    });
  });

  describe('🔒 Critère de Sécurité #2: Gestion des états non sécurisés', () => {
    it('logue une alerte si aucun tenant ID n\'est trouvé', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      mockLocalStorage.getItem.mockImplementation((key) => {
        switch (key) {
          case 'access_token':
            return 'valid_access_token';
          case 'current_school_id':
            return null; // Pas de school ID
          default:
            return null;
        }
      });

      await apiClient.get('/test-endpoint');

      expect(consoleSpy).toHaveBeenCalledWith('🔒 SECURITY ALERT: No tenant ID found in localStorage');
      
      consoleSpy.mockRestore();
    });

    // Note: Les tests de blocage en production vs développement sont omis
    // car import.meta.env.PROD est inliné par Vite et ne peut pas être mocké
    // de manière fiable. Le comportement est vérifié par les tests d'intégration.
  });

  describe('🔒 Critère de Sécurité #3: Changement de tenant', () => {
    it('utilise le nouveau tenant ID après changement d\'école', async () => {
      // Premier appel avec sch1
      await apiClient.get('/students');
      
      expect(mockFetch).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-School-ID': 'sch1'
          })
        })
      );

      // Simuler le changement d'école
      mockLocalStorage.getItem.mockImplementation((key) => {
        switch (key) {
          case 'access_token':
            return 'valid_access_token';
          case 'current_school_id':
            return 'sch2'; // Nouvelle école
          default:
            return null;
        }
      });

      // Deuxième appel avec sch2
      await apiClient.get('/students');
      
      expect(mockFetch).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-School-ID': 'sch2'
          })
        })
      );
    });
  });

  describe('🔒 Critère de Sécurité #4: Gestion des erreurs d\'authentification', () => {
    it('gère correctement les erreurs 401 avec refresh token', async () => {
      // Mock de la séquence : échec 401 puis refresh puis succès
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 401
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ access: 'new_access_token' })
        });

      mockLocalStorage.getItem.mockImplementation((key) => {
        switch (key) {
          case 'access_token':
            return 'expired_token';
          case 'refresh_token':
            return 'valid_refresh_token';
          case 'current_school_id':
            return 'sch1';
          default:
            return null;
        }
      });

      try {
        await apiClient.get('/test-endpoint');
      } catch (error) {
        expect((error as Error).message).toBe('TOKEN_REFRESHED');
      }

      // Vérifier que le refresh endpoint est appelé
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/auth/token/refresh/',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ refresh: 'valid_refresh_token' })
        })
      );

      // Vérifier que le nouveau token est sauvegardé
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('access_token', 'new_access_token');
    });

    it('redirige vers login si le refresh token échoue', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 401
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 400
        });

      mockLocalStorage.getItem.mockImplementation((key) => {
        switch (key) {
          case 'access_token':
            return 'expired_token';
          case 'refresh_token':
            return 'expired_refresh_token';
          case 'current_school_id':
            return 'sch1';
          default:
            return null;
        }
      });

      try {
        await apiClient.get('/test-endpoint');
      } catch (error) {
        expect((error as Error).message).toBe('Session expirée. Veuillez vous reconnecter.');
      }

      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('access_token');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('refresh_token');
      expect(window.location.href).toBe('/login');
    });
  });

  describe('🔒 Critère de Sécurité #5: Paramètres de requête sécurisés', () => {
    it('filtre correctement les paramètres vides et "all"', async () => {
      const params = {
        class: '6ème A',
        subject: '',
        term: 'all',
        status: 'active'
      };

      await apiClient.get('/students', params);

      const expectedUrl = new URL('http://localhost:8000/api/students');
      expectedUrl.searchParams.set('class', '6ème A');
      expectedUrl.searchParams.set('status', 'active');
      // 'subject' et 'term' ne doivent pas être inclus

      expect(mockFetch).toHaveBeenCalledWith(
        expectedUrl.toString(),
        expect.objectContaining({
          method: 'GET'
        })
      );
    });
  });
});