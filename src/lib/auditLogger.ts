/**
 * Audit Logger — Trace les accès aux données par école (tenant).
 * 
 * 🔒 Enregistre : accès tenant, changements d'école, tentatives non autorisées.
 * Stockage : localStorage avec rotation automatique (max 500 entrées).
 */

export type AuditEventType =
  | "TENANT_DATA_ACCESS"
  | "SCHOOL_SWITCH"
  | "UNAUTHORIZED_ACCESS"
  | "API_REQUEST_BLOCKED"
  | "API_NO_TENANT"
  | "LOGOUT";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  eventType: AuditEventType;
  schoolId: string | null;
  schoolName: string | null;
  userId: string | null;
  userRole: string | null;
  details: string;
  metadata?: Record<string, unknown>;
}

const STORAGE_KEY = "security_audit_log";
const MAX_ENTRIES = 500;

function generateId(): string {
  return `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getStoredLogs(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    console.warn("🔒 Corrupted audit log, resetting.");
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

function persistLogs(logs: AuditLogEntry[]): void {
  // Rotate: keep only the latest MAX_ENTRIES
  const trimmed = logs.length > MAX_ENTRIES ? logs.slice(-MAX_ENTRIES) : logs;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}

export const auditLogger = {
  log(
    eventType: AuditEventType,
    details: string,
    context?: {
      schoolId?: string | null;
      schoolName?: string | null;
      userId?: string | null;
      userRole?: string | null;
      metadata?: Record<string, unknown>;
    }
  ): void {
    const entry: AuditLogEntry = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      eventType,
      schoolId: context?.schoolId ?? null,
      schoolName: context?.schoolName ?? null,
      userId: context?.userId ?? null,
      userRole: context?.userRole ?? null,
      details,
      metadata: context?.metadata,
    };

    const logs = getStoredLogs();
    logs.push(entry);
    persistLogs(logs);

    // Also log to console for dev visibility
    const icon = eventType === "UNAUTHORIZED_ACCESS" || eventType === "API_REQUEST_BLOCKED" ? "🚨" : "📋";
    console.log(`${icon} AUDIT [${eventType}]: ${details}`, context?.metadata || "");
  },

  getAll(): AuditLogEntry[] {
    return getStoredLogs();
  },

  getBySchool(schoolId: string): AuditLogEntry[] {
    return getStoredLogs().filter(e => e.schoolId === schoolId);
  },

  getByType(eventType: AuditEventType): AuditLogEntry[] {
    return getStoredLogs().filter(e => e.eventType === eventType);
  },

  getSecurityAlerts(): AuditLogEntry[] {
    return getStoredLogs().filter(
      e => e.eventType === "UNAUTHORIZED_ACCESS" || e.eventType === "API_REQUEST_BLOCKED"
    );
  },

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },

  getStats() {
    const logs = getStoredLogs();
    const byType: Record<string, number> = {};
    const bySchool: Record<string, number> = {};
    let alertCount = 0;

    for (const log of logs) {
      byType[log.eventType] = (byType[log.eventType] || 0) + 1;
      if (log.schoolName) {
        bySchool[log.schoolName] = (bySchool[log.schoolName] || 0) + 1;
      }
      if (log.eventType === "UNAUTHORIZED_ACCESS" || log.eventType === "API_REQUEST_BLOCKED") {
        alertCount++;
      }
    }

    return { total: logs.length, byType, bySchool, alertCount };
  },
};
