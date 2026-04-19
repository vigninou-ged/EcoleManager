/**
 * Historique des attributions de classes aux professeurs.
 * Stocké en localStorage avec rotation (max 200 entrées).
 */

export interface AssignmentLogEntry {
  id: string;
  timestamp: string;
  teacherId: string;
  teacherName: string;
  previousClasses: string[];
  newClasses: string[];
  addedClasses: string[];
  removedClasses: string[];
  changedBy: string; // role qui a fait le changement
}

const STORAGE_KEY = "class_assignment_history";
const MAX_ENTRIES = 200;

function generateId(): string {
  return `assign_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getStored(): AssignmentLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

function persist(logs: AssignmentLogEntry[]): void {
  const trimmed = logs.length > MAX_ENTRIES ? logs.slice(-MAX_ENTRIES) : logs;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}

export const assignmentHistory = {
  log(params: {
    teacherId: string;
    teacherName: string;
    previousClasses: string[];
    newClasses: string[];
    changedBy: string;
  }): void {
    const added = params.newClasses.filter(c => !params.previousClasses.includes(c));
    const removed = params.previousClasses.filter(c => !params.newClasses.includes(c));

    if (added.length === 0 && removed.length === 0) return; // no change

    const entry: AssignmentLogEntry = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      teacherId: params.teacherId,
      teacherName: params.teacherName,
      previousClasses: params.previousClasses,
      newClasses: params.newClasses,
      addedClasses: added,
      removedClasses: removed,
      changedBy: params.changedBy,
    };

    const logs = getStored();
    logs.push(entry);
    persist(logs);
  },

  getAll(): AssignmentLogEntry[] {
    return getStored().sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};
