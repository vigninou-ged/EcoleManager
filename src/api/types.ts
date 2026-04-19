/**
 * Types partagés entre le frontend et le backend Django REST.
 * Ces interfaces correspondent aux sérialiseurs Django.
 */

export type UserRole = "directeur" | "censeur" | "secretaire" | "comptable" | "enseignant" | "parent" | "eleve" | "superadmin";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  is_active: boolean;
  /** École à laquelle l'utilisateur est rattaché. `null` uniquement pour superadmin. */
  school_id: string | null;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

export interface Student {
  id: string;
  name: string;
  class_name: string;
  parent_id: string;
  parent_name: string;
  email: string;
  avatar?: string;
}

export interface Subject {
  id: string;
  name: string;
  coefficient: number;
  teacher_id: string;
  class_name: string;
}

export interface Grade {
  id: string;
  student_id: string;
  subject_id: string;
  grade: number;
  term: 1 | 2 | 3;
  created_at: string;
}

export interface CreateGradeRequest {
  student_id: string;
  subject_id: string;
  grade: number;
  term: 1 | 2 | 3;
}

export interface Absence {
  id: string;
  student_id: string;
  date: string;
  reason: string;
}

export interface CreateAbsenceRequest {
  student_id: string;
  date: string;
  reason: string;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  subject: string;
  classes: string[];
}


export interface Notification {
  id: string;
  /** ID de l'utilisateur destinataire (aligné backend Django : filtrage par `user_id`). */
  user_id: string;
  message: string;
  type: "absence" | "grade" | "bulletin";
  read: boolean;
  created_at: string;
}

export interface ClassInfo {
  name: string;
  student_count: number;
}

export interface DashboardStats {
  total_students: number;
  total_teachers: number;
  total_absences: number;
  total_classes: number;
}

export interface StudentAverage {
  student_id: string;
  average: number;
  term?: number;
}

// Pagination Django REST Framework
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  author_id: string;
  author_name: string;
  created_at: string;
  target_roles: UserRole[];
}


// ─── New Academic Types ────────────────────────────────────

export interface Evaluation {
  id: string;
  student_id: string;
  subject_id: string;
  grade: number;
  date: string;
  type: "interrogation" | "devoir";
  created_at: string;
  term: 1 | 2 | 3;
}

export interface CreateEvaluationRequest {
  student_id: string;
  subject_id: string;
  grade: number;
  date: string;
  type: "interrogation" | "devoir";
  term: 1 | 2 | 3;
}

export interface SubjectAverage {
  subject_id: string;
  subject_name: string;
  coefficient: number;
  moyenne_interrogation: number;
  moyenne_devoir: number;
  moyenne_matiere: number;
}

export interface RankingEntry {
  student_id: string;
  student_name: string;
  class_name: string;
  moyenne: number;
  rank: number;
}

export interface DeliberationEntry {
  student_id: string;
  student_name: string;
  class_name: string;
  moyenne_generale: number;
  status: "ADMIS" | "AJOURNÉ" | "REFUSÉ";
  comment: string;
  rank: number;
}

export interface DeliberationRecord {
  id: string;
  class_name: string;
  term: 1 | 2 | 3;
  validated: boolean;
  validated_at?: string;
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

export interface BulletinData {
  student_id: string;
  student_name: string;
  class_name: string;
  term: number;
  subjects: {
    name: string;
    coefficient: number;
    moyenne_interrogation: number;
    moyenne_devoir: number;
    moyenne_matiere: number;
  }[];
  moyenne_generale: number;
  rank: number;
  total_students: number;
  status: "ADMIS" | "AJOURNÉ" | "REFUSÉ";
  comment: string;
}

// ─── Evaluation Documents (Upload épreuves/corrections) ────
export interface EvaluationDocument {
  id: string;
  evaluation_id: string;
  file_name: string;
  file_url: string;
  file_type: "epreuve" | "correction";
  uploaded_by: string;
  uploaded_at: string;
}

export interface CreateEvaluationDocumentRequest {
  evaluation_id: string;
  file_name: string;
  file_url: string;
  file_type: "epreuve" | "correction";
}

// ─── Global Notifications ──────────────────────────────────
export interface GlobalNotification {
  id: string;
  user_id: string;
  user_role: UserRole;
  title: string;
  message: string;
  type: "grade" | "absence" | "bulletin" | "announcement" | "devoir" | "payment";
  read: boolean;
  link?: string;
  created_at: string;
}

// ─── Payments ──────────────────────────────────────────────
export type PaymentStatus = "pending" | "paid" | "overdue" | "partial";
export type PaymentType = "tuition" | "registration" | "transport" | "canteen" | "other";

export interface Payment {
  id: string;
  student_id: string;
  student_name: string;
  class_name: string;
  type: PaymentType;
  label: string;
  amount: number;
  amount_paid: number;
  status: PaymentStatus;
  due_date: string;
  paid_at?: string;
  created_at: string;
}

export interface CreatePaymentRequest {
  student_id: string;
  type: PaymentType;
  label: string;
  amount: number;
  due_date: string;
}

export interface PaymentReceipt {
  id: string;
  payment_id: string;
  receipt_number: string;
  amount: number;
  generated_at: string;
}

export interface RecordPaymentRequest {
  payment_id: string;
  amount: number;
}
