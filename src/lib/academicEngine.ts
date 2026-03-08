/**
 * Academic calculation engine.
 * All formulas for averages, deliberation, ranking, and grade locking.
 */

export interface SubjectWithCoef {
  id: string;
  name: string;
  coefficient: number;
  teacher_id?: string;
  class_name?: string;
}

export interface Evaluation {
  id: string;
  student_id: string;
  subject_id: string;
  grade: number;
  date: string;
  type: "interrogation" | "devoir";
  created_at: string; // ISO timestamp for locking
  term: 1 | 2 | 3;
}

export interface DeliberationResult {
  student_id: string;
  student_name: string;
  class_name: string;
  moyenne_generale: number;
  status: "ADMIS" | "AJOURNÉ" | "REFUSÉ";
  comment: string;
  rank: number;
  validated: boolean;
}

export interface SubjectAverage {
  subject_id: string;
  subject_name: string;
  coefficient: number;
  moyenne_interrogation: number;
  moyenne_devoir: number;
  moyenne_matiere: number;
  weighted: number; // moyenne_matiere * coefficient
}

export interface EvalReport {
  subject_id: string;
  subject_name: string;
  class_name: string;
  term: number;
  type: "interrogation" | "devoir";
  moyenne_classe: number;
  meilleure_note: number;
  plus_faible_note: number;
  distribution: { range: string; count: number }[];
  total_evaluations: number;
}

// ─── Grade locking ─────────────────────────────────────────
const LOCK_HOURS = 72;

export function isGradeLocked(createdAt: string): boolean {
  const created = new Date(createdAt).getTime();
  const now = Date.now();
  const diffHours = (now - created) / (1000 * 60 * 60);
  return diffHours > LOCK_HOURS;
}

export function getLockMessage(): string {
  return "Cette note ne peut plus être modifiée car le délai de 72h est dépassé.";
}

// ─── Averages ──────────────────────────────────────────────
export function computeAverage(grades: number[]): number {
  if (grades.length === 0) return 0;
  return Math.round((grades.reduce((s, g) => s + g, 0) / grades.length) * 100) / 100;
}

export function computeSubjectAverages(
  evaluations: Evaluation[],
  subjects: SubjectWithCoef[],
  studentId: string,
  term?: number
): SubjectAverage[] {
  return subjects.map(sub => {
    let evals = evaluations.filter(
      e => e.student_id === studentId && e.subject_id === sub.id
    );
    if (term) evals = evals.filter(e => e.term === term);

    const interrogations = evals.filter(e => e.type === "interrogation").map(e => e.grade);
    const devoirs = evals.filter(e => e.type === "devoir").map(e => e.grade);

    const moyInterro = computeAverage(interrogations);
    const moyDevoir = computeAverage(devoirs);

    // moyenne_matiere = (moy_interro + moy_devoir) / 2
    const hasGrades = interrogations.length > 0 || devoirs.length > 0;
    const moyMatiere = hasGrades
      ? Math.round(((moyInterro + moyDevoir) / 2) * 100) / 100
      : 0;

    return {
      subject_id: sub.id,
      subject_name: sub.name,
      coefficient: sub.coefficient,
      moyenne_interrogation: moyInterro,
      moyenne_devoir: moyDevoir,
      moyenne_matiere: moyMatiere,
      weighted: Math.round(moyMatiere * sub.coefficient * 100) / 100,
    };
  }).filter(sa => sa.moyenne_matiere > 0);
}

export function computeGeneralAverage(subjectAverages: SubjectAverage[]): number {
  if (subjectAverages.length === 0) return 0;
  const totalWeighted = subjectAverages.reduce((s, sa) => s + sa.weighted, 0);
  const totalCoef = subjectAverages.reduce((s, sa) => s + sa.coefficient, 0);
  if (totalCoef === 0) return 0;
  return Math.round((totalWeighted / totalCoef) * 100) / 100;
}

// ─── Deliberation ──────────────────────────────────────────
export function getDeliberationStatus(moyenne: number): {
  status: "ADMIS" | "AJOURNÉ" | "REFUSÉ";
  comment: string;
} {
  if (moyenne >= 10) {
    return { status: "ADMIS", comment: "Résultats satisfaisants. Passage accordé." };
  }
  if (moyenne >= 8) {
    return { status: "AJOURNÉ", comment: "Résultats insuffisants. Session de rattrapage requise." };
  }
  return { status: "REFUSÉ", comment: "Résultats très insuffisants. Redoublement." };
}

// ─── Ranking ───────────────────────────────────────────────
export function computeRankings(
  studentAverages: { student_id: string; moyenne: number }[]
): { student_id: string; moyenne: number; rank: number }[] {
  const sorted = [...studentAverages].sort((a, b) => b.moyenne - a.moyenne);
  return sorted.map((sa, idx) => ({ ...sa, rank: idx + 1 }));
}

// ─── Evaluation Report ─────────────────────────────────────
export function generateEvalReport(
  evaluations: Evaluation[],
  subjectName: string,
  subjectId: string,
  className: string,
  term: number,
  type: "interrogation" | "devoir"
): EvalReport {
  const filtered = evaluations.filter(
    e => e.subject_id === subjectId && e.type === type && e.term === term
  );
  const grades = filtered.map(e => e.grade);

  const distribution = [
    { range: "0-4", count: grades.filter(g => g < 5).length },
    { range: "5-9", count: grades.filter(g => g >= 5 && g < 10).length },
    { range: "10-14", count: grades.filter(g => g >= 10 && g < 15).length },
    { range: "15-20", count: grades.filter(g => g >= 15).length },
  ];

  return {
    subject_id: subjectId,
    subject_name: subjectName,
    class_name: className,
    term,
    type,
    moyenne_classe: computeAverage(grades),
    meilleure_note: grades.length ? Math.max(...grades) : 0,
    plus_faible_note: grades.length ? Math.min(...grades) : 0,
    distribution,
    total_evaluations: grades.length,
  };
}
