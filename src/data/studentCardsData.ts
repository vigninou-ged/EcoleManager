import { students, classes } from "@/data/mockData";

export type KycStatus = "verified" | "pending" | "rejected" | "none";
export type CardStatus = "active" | "lost" | "reissued" | "none";

export interface StudentCardRecord {
  studentId: string;
  studentNumber: string;
  dateOfBirth: string;
  photo: string | null;
  kycStatus: KycStatus;
  cardStatus: CardStatus;
  cardNumber: string | null;
  issuedAt: string | null;
  cardUsages: ("access" | "library" | "canteen" | "identity")[];
}

// Generate mock card data from existing students
export const studentCards: StudentCardRecord[] = [
  {
    studentId: "st1", studentNumber: "ETU-2025-001", dateOfBirth: "2012-03-15",
    photo: null, kycStatus: "verified", cardStatus: "active",
    cardNumber: "CARD-001-2025", issuedAt: "2025-09-10",
    cardUsages: ["access", "library", "canteen", "identity"],
  },
  {
    studentId: "st2", studentNumber: "ETU-2025-002", dateOfBirth: "2012-07-22",
    photo: null, kycStatus: "verified", cardStatus: "active",
    cardNumber: "CARD-002-2025", issuedAt: "2025-09-10",
    cardUsages: ["access", "library", "identity"],
  },
  {
    studentId: "st3", studentNumber: "ETU-2025-003", dateOfBirth: "2012-11-08",
    photo: null, kycStatus: "pending", cardStatus: "none",
    cardNumber: null, issuedAt: null,
    cardUsages: [],
  },
  {
    studentId: "st4", studentNumber: "ETU-2025-004", dateOfBirth: "2011-05-30",
    photo: null, kycStatus: "none", cardStatus: "none",
    cardNumber: null, issuedAt: null,
    cardUsages: [],
  },
  {
    studentId: "st5", studentNumber: "ETU-2025-005", dateOfBirth: "2011-09-14",
    photo: null, kycStatus: "verified", cardStatus: "lost",
    cardNumber: "CARD-005-2025", issuedAt: "2025-09-10",
    cardUsages: ["access", "identity"],
  },
  {
    studentId: "st6", studentNumber: "ETU-2025-006", dateOfBirth: "2011-01-25",
    photo: null, kycStatus: "rejected", cardStatus: "none",
    cardNumber: null, issuedAt: null,
    cardUsages: [],
  },
  {
    studentId: "st7", studentNumber: "ETU-2025-007", dateOfBirth: "2010-06-12",
    photo: null, kycStatus: "verified", cardStatus: "active",
    cardNumber: "CARD-007-2025", issuedAt: "2025-09-12",
    cardUsages: ["access", "library", "canteen", "identity"],
  },
  {
    studentId: "st8", studentNumber: "ETU-2025-008", dateOfBirth: "2010-12-03",
    photo: null, kycStatus: "verified", cardStatus: "reissued",
    cardNumber: "CARD-008-2025-R1", issuedAt: "2026-01-15",
    cardUsages: ["access", "library", "identity"],
  },
];

export function getStudentCard(studentId: string): StudentCardRecord | undefined {
  return studentCards.find(c => c.studentId === studentId);
}

export function getKycLabel(status: KycStatus): string {
  const labels: Record<KycStatus, string> = {
    verified: "Vérifié",
    pending: "En attente",
    rejected: "Rejeté",
    none: "Non soumis",
  };
  return labels[status];
}

export function getCardStatusLabel(status: CardStatus): string {
  const labels: Record<CardStatus, string> = {
    active: "Active",
    lost: "Perdue",
    reissued: "Rééditée",
    none: "Non générée",
  };
  return labels[status];
}
