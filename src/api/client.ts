/**
 * API Client — Configuration centralisée pour le backend Django REST.
 * 
 * En mode développement, les appels API utilisent les données mockées (fallback).
 * En production, ils appellent le backend Django via BASE_URL.
 */

import { auditLogger } from "@/lib/auditLogger";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

/** Auth endpoints that do NOT require tenant headers */
const AUTH_ENDPOINTS = [
  "/auth/token/",
  "/auth/token/refresh/",
  "/auth/token/blacklist/",
  "/auth/register/",
  "/auth/me/",
  "/auth/password-reset/",
  "/auth/password-reset/confirm/",
];

function isAuthEndpoint(endpoint: string): boolean {
  return AUTH_ENDPOINTS.some(ae => endpoint.startsWith(ae));
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getHeaders(endpoint: string): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    const token = localStorage.getItem("access_token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // Skip tenant headers for auth endpoints
    if (!isAuthEndpoint(endpoint)) {
      const schoolId = localStorage.getItem("current_school_id");
      if (!schoolId) {
        console.warn("⚠️ No tenant ID found — API call may fail for tenant-scoped endpoint:", endpoint);
        auditLogger.log("API_NO_TENANT", "Requête API sans tenant ID", {
          metadata: { endpoint },
        });
        // Don't throw — let the backend decide if this is an error
      } else {
        headers["X-School-ID"] = schoolId;
        headers["X-Tenant-Id"] = schoolId;
      }
    }

    return headers;
  }

  /**
   * 🔒 Vérifie qu'une réponse API ne contient pas de données provenant d'un autre tenant.
   * Inspecte récursivement (1 niveau) les champs `school_id` présents.
   * En cas de mismatch : audit + erreur bloquante.
   */
  private assertTenantIntegrity(endpoint: string, payload: unknown): void {
    if (isAuthEndpoint(endpoint)) return;
    const expected = localStorage.getItem("current_school_id");
    if (!expected || payload == null || typeof payload !== "object") return;

    const check = (item: unknown): string | null => {
      if (!item || typeof item !== "object") return null;
      const sid = (item as Record<string, unknown>).school_id;
      if (typeof sid === "string" && sid !== expected) return sid;
      return null;
    };

    const obj = payload as Record<string, unknown>;
    const candidates: unknown[] = Array.isArray(obj.results) ? obj.results : [obj];

    for (const item of candidates) {
      const foreign = check(item);
      if (foreign) {
        auditLogger.log("UNAUTHORIZED_ACCESS", `Réponse API d'un autre tenant rejetée`, {
          schoolId: expected,
          metadata: { endpoint, foreignSchoolId: foreign },
        });
        console.error(`🔒 Tenant mismatch on ${endpoint}: expected=${expected}, got=${foreign}`);
        throw new Error("Accès refusé : données d'un autre établissement détectées.");
      }
    }
  }

  private async handleResponse<T>(response: Response, endpoint: string, retryFn?: () => Promise<Response>): Promise<T> {
    if (response.status === 401 && retryFn) {
      const refreshed = await this.refreshToken();
      if (!refreshed) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/login";
        throw new Error("Session expirée. Veuillez vous reconnecter.");
      }
      // Re-attempt the original request with the new token
      const retryResponse = await retryFn();
      return this.handleResponse<T>(retryResponse, endpoint);
    }

    if (response.status === 401) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      window.location.href = "/login";
      throw new Error("Session expirée. Veuillez vous reconnecter.");
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur serveur" }));
      throw new Error(error.detail || `Erreur ${response.status}`);
    }

    if (response.status === 204) return {} as T;
    const data = await response.json();
    this.assertTenantIntegrity(endpoint, data);
    return data as T;
  }

  private async refreshToken(): Promise<boolean> {
    const refreshToken = localStorage.getItem("refresh_token");
    if (!refreshToken) return false;

    try {
      const response = await fetch(`${this.baseUrl}/auth/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (!response.ok) return false;

      const data = await response.json();
      localStorage.setItem("access_token", data.access);
      if (data.refresh) {
        localStorage.setItem("refresh_token", data.refresh);
      }
      return true;
    } catch {
      return false;
    }
  }

  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value && value !== "all") url.searchParams.set(key, value);
      });
    }

    const doFetch = () => fetch(url.toString(), { method: "GET", headers: this.getHeaders(endpoint) });
    const response = await doFetch();
    return this.handleResponse<T>(response, endpoint, doFetch);
  }

  async post<T>(endpoint: string, body?: unknown): Promise<T> {
    const doFetch = () => fetch(`${this.baseUrl}${endpoint}`, {
      method: "POST", headers: this.getHeaders(endpoint), body: body ? JSON.stringify(body) : undefined,
    });
    const response = await doFetch();
    return this.handleResponse<T>(response, endpoint, doFetch);
  }

  async put<T>(endpoint: string, body?: unknown): Promise<T> {
    const doFetch = () => fetch(`${this.baseUrl}${endpoint}`, {
      method: "PUT", headers: this.getHeaders(endpoint), body: body ? JSON.stringify(body) : undefined,
    });
    const response = await doFetch();
    return this.handleResponse<T>(response, endpoint, doFetch);
  }

  async patch<T>(endpoint: string, body?: unknown): Promise<T> {
    const doFetch = () => fetch(`${this.baseUrl}${endpoint}`, {
      method: "PATCH", headers: this.getHeaders(endpoint), body: body ? JSON.stringify(body) : undefined,
    });
    const response = await doFetch();
    return this.handleResponse<T>(response, endpoint, doFetch);
  }

  async delete<T = void>(endpoint: string): Promise<T> {
    const doFetch = () => fetch(`${this.baseUrl}${endpoint}`, {
      method: "DELETE", headers: this.getHeaders(endpoint),
    });
    const response = await doFetch();
    return this.handleResponse<T>(response, endpoint, doFetch);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
export default apiClient;
