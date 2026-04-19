/**
 * JWT utility — Decode JWT tokens without external dependencies.
 */
import type { UserRole } from "@/api/types";

interface JWTPayload {
  user_id?: string;
  role?: UserRole;
  email?: string;
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}

/**
 * Decode a JWT token payload (base64url).
 * Does NOT verify the signature — that's the backend's job.
 */
export function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1];
    const decoded = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

/**
 * Extract the user role from a JWT token.
 * Falls back to "directeur" if role is not present.
 */
export function getRoleFromToken(token: string): UserRole {
  const payload = decodeJWT(token);
  if (payload?.role) return payload.role;
  return "directeur";
}

/**
 * Check if a JWT token is expired.
 */
export function isTokenExpired(token: string): boolean {
  const payload = decodeJWT(token);
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000;
}
