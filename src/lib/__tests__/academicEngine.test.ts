import { describe, it, expect, vi } from "vitest";
import {
  computeAverage,
  computeSubjectAverages,
  computeGeneralAverage,
  getDeliberationStatus,
  computeRankings,
  isGradeLocked,
  generateEvalReport,
  type Evaluation,
  type SubjectWithCoef,
} from "../academicEngine";

// ─── computeAverage ────────────────────────────────────────
describe("computeAverage", () => {
  it("returns 0 for empty array", () => {
    expect(computeAverage([])).toBe(0);
  });

  it("computes simple average", () => {
    expect(computeAverage([10, 14, 16])).toBeCloseTo(13.33, 1);
  });

  it("handles single grade", () => {
    expect(computeAverage([18])).toBe(18);
  });

  it("rounds to 2 decimals", () => {
    expect(computeAverage([7, 8, 9])).toBe(8);
  });
});

// ─── isGradeLocked ─────────────────────────────────────────
describe("isGradeLocked", () => {
  it("returns false for recent grade (< 72h)", () => {
    const recent = new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(); // 10h ago
    expect(isGradeLocked(recent)).toBe(false);
  });

  it("returns true for old grade (> 72h)", () => {
    const old = new Date(Date.now() - 1000 * 60 * 60 * 100).toISOString(); // 100h ago
    expect(isGradeLocked(old)).toBe(true);
  });

  it("returns false for exactly 72h boundary (just under)", () => {
    const boundary = new Date(Date.now() - 1000 * 60 * 60 * 71).toISOString();
    expect(isGradeLocked(boundary)).toBe(false);
  });
});

// ─── computeSubjectAverages ────────────────────────────────
describe("computeSubjectAverages", () => {
  const subjects: SubjectWithCoef[] = [
    { id: "math", name: "Maths", coefficient: 4 },
    { id: "fr", name: "Français", coefficient: 3 },
  ];

  const evals: Evaluation[] = [
    { id: "e1", student_id: "s1", subject_id: "math", grade: 14, date: "2025-01-10", type: "interrogation", created_at: "2025-01-10T10:00:00Z", term: 1 },
    { id: "e2", student_id: "s1", subject_id: "math", grade: 16, date: "2025-01-15", type: "devoir", created_at: "2025-01-15T10:00:00Z", term: 1 },
    { id: "e3", student_id: "s1", subject_id: "fr", grade: 12, date: "2025-01-10", type: "interrogation", created_at: "2025-01-10T10:00:00Z", term: 1 },
    { id: "e4", student_id: "s1", subject_id: "fr", grade: 10, date: "2025-01-15", type: "devoir", created_at: "2025-01-15T10:00:00Z", term: 1 },
    { id: "e5", student_id: "s2", subject_id: "math", grade: 8, date: "2025-01-10", type: "interrogation", created_at: "2025-01-10T10:00:00Z", term: 1 },
  ];

  it("computes averages for a student", () => {
    const result = computeSubjectAverages(evals, subjects, "s1", 1);
    expect(result).toHaveLength(2);

    const math = result.find(r => r.subject_id === "math")!;
    expect(math.moyenne_interrogation).toBe(14);
    expect(math.moyenne_devoir).toBe(16);
    expect(math.moyenne_matiere).toBe(15); // (14+16)/2
    expect(math.weighted).toBe(60); // 15 * 4
  });

  it("filters by term", () => {
    const term2Evals: Evaluation[] = [
      ...evals,
      { id: "e6", student_id: "s1", subject_id: "math", grade: 18, date: "2025-04-10", type: "interrogation", created_at: "2025-04-10T10:00:00Z", term: 2 },
    ];
    const result = computeSubjectAverages(term2Evals, subjects, "s1", 2);
    expect(result).toHaveLength(1);
    expect(result[0].subject_id).toBe("math");
    expect(result[0].moyenne_interrogation).toBe(18);
  });

  it("excludes subjects with no grades for the student", () => {
    const result = computeSubjectAverages(evals, subjects, "s2", 1);
    expect(result).toHaveLength(1);
    expect(result[0].subject_id).toBe("math");
  });

  it("returns empty for student with no evals", () => {
    const result = computeSubjectAverages(evals, subjects, "s99", 1);
    expect(result).toHaveLength(0);
  });
});

// ─── computeGeneralAverage ─────────────────────────────────
describe("computeGeneralAverage", () => {
  it("returns 0 for no subjects", () => {
    expect(computeGeneralAverage([])).toBe(0);
  });

  it("computes weighted average correctly", () => {
    const avg = computeGeneralAverage([
      { subject_id: "math", subject_name: "Maths", coefficient: 4, moyenne_interrogation: 14, moyenne_devoir: 16, moyenne_matiere: 15, weighted: 60 },
      { subject_id: "fr", subject_name: "Français", coefficient: 3, moyenne_interrogation: 12, moyenne_devoir: 10, moyenne_matiere: 11, weighted: 33 },
    ]);
    // (60 + 33) / (4 + 3) = 93 / 7 = 13.29
    expect(avg).toBeCloseTo(13.29, 1);
  });
});

// ─── getDeliberationStatus ─────────────────────────────────
describe("getDeliberationStatus", () => {
  it("returns ADMIS for moyenne >= 10", () => {
    expect(getDeliberationStatus(14).status).toBe("ADMIS");
    expect(getDeliberationStatus(10).status).toBe("ADMIS");
  });

  it("returns AJOURNÉ for moyenne between 8 and 10", () => {
    expect(getDeliberationStatus(9).status).toBe("AJOURNÉ");
    expect(getDeliberationStatus(8).status).toBe("AJOURNÉ");
  });

  it("returns REFUSÉ for moyenne < 8", () => {
    expect(getDeliberationStatus(7.99).status).toBe("REFUSÉ");
    expect(getDeliberationStatus(0).status).toBe("REFUSÉ");
  });

  it("includes appropriate comments", () => {
    expect(getDeliberationStatus(15).comment).toContain("satisfaisants");
    expect(getDeliberationStatus(9).comment).toContain("rattrapage");
    expect(getDeliberationStatus(5).comment).toContain("Redoublement");
  });
});

// ─── computeRankings ───────────────────────────────────────
describe("computeRankings", () => {
  it("ranks students by descending moyenne", () => {
    const result = computeRankings([
      { student_id: "s1", moyenne: 12 },
      { student_id: "s2", moyenne: 16 },
      { student_id: "s3", moyenne: 14 },
    ]);
    expect(result[0]).toEqual({ student_id: "s2", moyenne: 16, rank: 1 });
    expect(result[1]).toEqual({ student_id: "s3", moyenne: 14, rank: 2 });
    expect(result[2]).toEqual({ student_id: "s1", moyenne: 12, rank: 3 });
  });

  it("handles empty array", () => {
    expect(computeRankings([])).toEqual([]);
  });

  it("handles single student", () => {
    const result = computeRankings([{ student_id: "s1", moyenne: 15 }]);
    expect(result).toEqual([{ student_id: "s1", moyenne: 15, rank: 1 }]);
  });
});

// ─── generateEvalReport ────────────────────────────────────
describe("generateEvalReport", () => {
  const evals: Evaluation[] = [
    { id: "e1", student_id: "s1", subject_id: "math", grade: 3, date: "2025-01-10", type: "interrogation", created_at: "2025-01-10T10:00:00Z", term: 1 },
    { id: "e2", student_id: "s2", subject_id: "math", grade: 8, date: "2025-01-10", type: "interrogation", created_at: "2025-01-10T10:00:00Z", term: 1 },
    { id: "e3", student_id: "s3", subject_id: "math", grade: 12, date: "2025-01-10", type: "interrogation", created_at: "2025-01-10T10:00:00Z", term: 1 },
    { id: "e4", student_id: "s4", subject_id: "math", grade: 17, date: "2025-01-10", type: "interrogation", created_at: "2025-01-10T10:00:00Z", term: 1 },
  ];

  it("generates correct report", () => {
    const report = generateEvalReport(evals, "Maths", "math", "6eA", 1, "interrogation");
    expect(report.total_evaluations).toBe(4);
    expect(report.meilleure_note).toBe(17);
    expect(report.plus_faible_note).toBe(3);
    expect(report.moyenne_classe).toBe(10);
  });

  it("generates correct distribution", () => {
    const report = generateEvalReport(evals, "Maths", "math", "6eA", 1, "interrogation");
    expect(report.distribution).toEqual([
      { range: "0-4", count: 1 },
      { range: "5-9", count: 1 },
      { range: "10-14", count: 1 },
      { range: "15-20", count: 1 },
    ]);
  });

  it("returns zeros for no matching evals", () => {
    const report = generateEvalReport([], "Maths", "math", "6eA", 1, "interrogation");
    expect(report.total_evaluations).toBe(0);
    expect(report.meilleure_note).toBe(0);
    expect(report.plus_faible_note).toBe(0);
    expect(report.moyenne_classe).toBe(0);
  });
});
