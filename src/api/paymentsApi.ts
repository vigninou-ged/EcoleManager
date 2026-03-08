import apiClient from "./client";
import type { Payment, CreatePaymentRequest, PaymentReceipt, RecordPaymentRequest, PaginatedResponse, PaymentType } from "./types";
import { students } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

// Extended mock data with more students and payment types
let localPayments: Payment[] = [
  // Aminata Diallo - 6ème A
  { id: "pay1", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "tuition", label: "Scolarité T1", amount: 150000, amount_paid: 150000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-05", created_at: "2025-09-01" },
  { id: "pay2", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "tuition", label: "Scolarité T2", amount: 150000, amount_paid: 75000, status: "partial", due_date: "2026-01-01", created_at: "2025-09-01" },
  { id: "pay3", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "tuition", label: "Scolarité T3", amount: 150000, amount_paid: 0, status: "pending", due_date: "2026-04-01", created_at: "2025-09-01" },
  { id: "pay4", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "registration", label: "Frais d'inscription", amount: 50000, amount_paid: 50000, status: "paid", due_date: "2025-09-01", paid_at: "2025-09-02", created_at: "2025-09-01" },
  { id: "pay4b", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "canteen", label: "Cantine T1", amount: 35000, amount_paid: 35000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-03", created_at: "2025-09-01" },
  // Moussa Traoré - 6ème A
  { id: "pay5", student_id: "st2", student_name: "Moussa Traoré", class_name: "6ème A", type: "tuition", label: "Scolarité T1", amount: 150000, amount_paid: 150000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-10", created_at: "2025-09-01" },
  { id: "pay6", student_id: "st2", student_name: "Moussa Traoré", class_name: "6ème A", type: "tuition", label: "Scolarité T2", amount: 150000, amount_paid: 0, status: "overdue", due_date: "2026-01-01", created_at: "2025-09-01" },
  { id: "pay6b", student_id: "st2", student_name: "Moussa Traoré", class_name: "6ème A", type: "registration", label: "Frais d'inscription", amount: 50000, amount_paid: 50000, status: "paid", due_date: "2025-09-01", paid_at: "2025-09-05", created_at: "2025-09-01" },
  // Sophie Martin - 6ème B
  { id: "pay7", student_id: "st3", student_name: "Sophie Martin", class_name: "6ème B", type: "tuition", label: "Scolarité T1", amount: 150000, amount_paid: 150000, status: "paid", due_date: "2025-10-01", paid_at: "2025-09-28", created_at: "2025-09-01" },
  { id: "pay7b", student_id: "st3", student_name: "Sophie Martin", class_name: "6ème B", type: "tuition", label: "Scolarité T2", amount: 150000, amount_paid: 150000, status: "paid", due_date: "2026-01-01", paid_at: "2025-12-20", created_at: "2025-09-01" },
  // Youssef Benali - 5ème A
  { id: "pay8", student_id: "st4", student_name: "Youssef Benali", class_name: "5ème A", type: "tuition", label: "Scolarité T1", amount: 175000, amount_paid: 175000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-02", created_at: "2025-09-01" },
  { id: "pay9", student_id: "st4", student_name: "Youssef Benali", class_name: "5ème A", type: "canteen", label: "Cantine T1", amount: 45000, amount_paid: 45000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-02", created_at: "2025-09-01" },
  { id: "pay9b", student_id: "st4", student_name: "Youssef Benali", class_name: "5ème A", type: "tuition", label: "Scolarité T2", amount: 175000, amount_paid: 100000, status: "partial", due_date: "2026-01-01", created_at: "2025-09-01" },
  // Léa Dupont - 5ème A
  { id: "pay10", student_id: "st5", student_name: "Léa Dupont", class_name: "5ème A", type: "tuition", label: "Scolarité T1", amount: 175000, amount_paid: 0, status: "overdue", due_date: "2025-10-01", created_at: "2025-09-01" },
  { id: "pay10b", student_id: "st5", student_name: "Léa Dupont", class_name: "5ème A", type: "registration", label: "Frais d'inscription", amount: 50000, amount_paid: 50000, status: "paid", due_date: "2025-09-01", paid_at: "2025-09-01", created_at: "2025-09-01" },
  // Oumar Sy - 5ème B
  { id: "pay11", student_id: "st6", student_name: "Oumar Sy", class_name: "5ème B", type: "tuition", label: "Scolarité T1", amount: 150000, amount_paid: 0, status: "overdue", due_date: "2025-10-01", created_at: "2025-09-01" },
  { id: "pay11b", student_id: "st6", student_name: "Oumar Sy", class_name: "5ème B", type: "tuition", label: "Scolarité T2", amount: 150000, amount_paid: 0, status: "overdue", due_date: "2026-01-01", created_at: "2025-09-01" },
  // Chloé Bernard - 4ème A
  { id: "pay12", student_id: "st7", student_name: "Chloé Bernard", class_name: "4ème A", type: "tuition", label: "Scolarité T1", amount: 200000, amount_paid: 200000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-01", created_at: "2025-09-01" },
  { id: "pay12b", student_id: "st7", student_name: "Chloé Bernard", class_name: "4ème A", type: "transport", label: "Transport T1", amount: 30000, amount_paid: 30000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-05", created_at: "2025-09-01" },
  // Karim Haddad - 4ème A
  { id: "pay13", student_id: "st8", student_name: "Karim Haddad", class_name: "4ème A", type: "tuition", label: "Scolarité T1", amount: 200000, amount_paid: 120000, status: "partial", due_date: "2025-10-01", created_at: "2025-09-01" },
];

let localReceipts: PaymentReceipt[] = [
  { id: "rec1", payment_id: "pay1", receipt_number: "REC-2025-001", amount: 150000, generated_at: "2025-10-05" },
  { id: "rec2", payment_id: "pay4", receipt_number: "REC-2025-002", amount: 50000, generated_at: "2025-09-02" },
  { id: "rec3", payment_id: "pay5", receipt_number: "REC-2025-003", amount: 150000, generated_at: "2025-10-10" },
  { id: "rec4", payment_id: "pay7", receipt_number: "REC-2025-004", amount: 150000, generated_at: "2025-09-28" },
  { id: "rec5", payment_id: "pay8", receipt_number: "REC-2025-005", amount: 175000, generated_at: "2025-10-02" },
  { id: "rec6", payment_id: "pay9", receipt_number: "REC-2025-006", amount: 45000, generated_at: "2025-10-02" },
  { id: "rec7", payment_id: "pay4b", receipt_number: "REC-2025-007", amount: 35000, generated_at: "2025-10-03" },
  { id: "rec8", payment_id: "pay2", receipt_number: "REC-2025-008", amount: 75000, generated_at: "2025-12-15" },
  { id: "rec9", payment_id: "pay12", receipt_number: "REC-2025-009", amount: 200000, generated_at: "2025-10-01" },
  { id: "rec10", payment_id: "pay7b", receipt_number: "REC-2025-010", amount: 150000, generated_at: "2025-12-20" },
];

export const paymentsApi = {
  async getAll(params?: { student_id?: string; status?: string; class_name?: string; type?: string }): Promise<Payment[]> {
    if (USE_MOCK) {
      let result = [...localPayments];
      if (params?.student_id) result = result.filter(p => p.student_id === params.student_id);
      if (params?.status && params.status !== "all") result = result.filter(p => p.status === params.status);
      if (params?.class_name && params.class_name !== "all") result = result.filter(p => p.class_name === params.class_name);
      if (params?.type && params.type !== "all") result = result.filter(p => p.type === params.type);
      return result;
    }
    const response = await apiClient.get<PaginatedResponse<Payment>>("/payments/", params as Record<string, string>);
    return response.results ?? (response as unknown as Payment[]);
  },

  async getByStudent(studentId: string): Promise<Payment[]> {
    return this.getAll({ student_id: studentId });
  },

  async create(data: CreatePaymentRequest): Promise<Payment> {
    if (USE_MOCK) {
      const student = students.find(s => s.id === data.student_id);
      const newPayment: Payment = {
        id: `pay_${Date.now()}`,
        student_name: student?.name || "—",
        class_name: student?.class || "—",
        amount_paid: 0,
        status: "pending",
        created_at: new Date().toISOString(),
        ...data,
      };
      localPayments.push(newPayment);
      return newPayment;
    }
    return apiClient.post<Payment>("/payments/", data);
  },

  async recordPayment(data: RecordPaymentRequest): Promise<{ payment: Payment; receipt: PaymentReceipt }> {
    if (USE_MOCK) {
      const payment = localPayments.find(p => p.id === data.payment_id);
      if (!payment) throw new Error("Paiement non trouvé");
      payment.amount_paid += data.amount;
      if (payment.amount_paid >= payment.amount) {
        payment.status = "paid";
        payment.paid_at = new Date().toISOString();
      } else {
        payment.status = "partial";
      }
      const receipt: PaymentReceipt = {
        id: `rec_${Date.now()}`,
        payment_id: payment.id,
        receipt_number: `REC-${new Date().getFullYear()}-${String(localReceipts.length + 1).padStart(3, "0")}`,
        amount: data.amount,
        generated_at: new Date().toISOString(),
      };
      localReceipts.push(receipt);
      // Simulate sending receipt email to parent
      await simulateEmailSend(payment, receipt);
      return { payment: { ...payment }, receipt };
    }
    const payment = await apiClient.post<Payment>(`/payments/${data.payment_id}/record_payment/`, { amount: data.amount });
    const receipts = await this.getReceipts(data.payment_id);
    return { payment, receipt: receipts[receipts.length - 1] };
  },

  async getReceipts(paymentId: string): Promise<PaymentReceipt[]> {
    if (USE_MOCK) {
      return localReceipts.filter(r => r.payment_id === paymentId);
    }
    const response = await apiClient.get<PaginatedResponse<PaymentReceipt>>("/payment-receipts/", { payment_id: paymentId });
    return response.results ?? (response as unknown as PaymentReceipt[]);
  },

  async getAllReceipts(): Promise<PaymentReceipt[]> {
    if (USE_MOCK) return [...localReceipts];
    const response = await apiClient.get<PaginatedResponse<PaymentReceipt>>("/payment-receipts/");
    return response.results ?? (response as unknown as PaymentReceipt[]);
  },

  async getStats(): Promise<{
    total_expected: number;
    total_collected: number;
    total_pending: number;
    overdue_count: number;
    collection_rate: number;
    paid_count: number;
    partial_count: number;
    pending_count: number;
    by_type: { type: string; label: string; amount: number; collected: number }[];
    by_class: { class_name: string; expected: number; collected: number; defaulters: number }[];
    monthly: { month: string; expected: number; collected: number }[];
  }> {
    if (USE_MOCK) {
      const total_expected = localPayments.reduce((s, p) => s + p.amount, 0);
      const total_collected = localPayments.reduce((s, p) => s + p.amount_paid, 0);
      const total_pending = total_expected - total_collected;
      const overdue_count = localPayments.filter(p => p.status === "overdue").length;
      const collection_rate = total_expected > 0 ? Math.round((total_collected / total_expected) * 100) : 0;
      const paid_count = localPayments.filter(p => p.status === "paid").length;
      const partial_count = localPayments.filter(p => p.status === "partial").length;
      const pending_count = localPayments.filter(p => p.status === "pending").length;

      // By type
      const typeMap = new Map<string, { amount: number; collected: number }>();
      const typeLabels: Record<string, string> = { tuition: "Scolarité", registration: "Inscription", transport: "Transport", canteen: "Cantine", other: "Autre" };
      localPayments.forEach(p => {
        const prev = typeMap.get(p.type) || { amount: 0, collected: 0 };
        typeMap.set(p.type, { amount: prev.amount + p.amount, collected: prev.collected + p.amount_paid });
      });
      const by_type = Array.from(typeMap.entries()).map(([type, data]) => ({
        type, label: typeLabels[type] || type, ...data,
      }));

      // By class
      const classMap = new Map<string, { expected: number; collected: number; defaulters: Set<string> }>();
      localPayments.forEach(p => {
        const prev = classMap.get(p.class_name) || { expected: 0, collected: 0, defaulters: new Set<string>() };
        prev.expected += p.amount;
        prev.collected += p.amount_paid;
        if (p.status === "overdue") prev.defaulters.add(p.student_id);
        classMap.set(p.class_name, prev);
      });
      const by_class = Array.from(classMap.entries()).map(([class_name, data]) => ({
        class_name, expected: data.expected, collected: data.collected, defaulters: data.defaulters.size,
      }));

      // Monthly
      const monthly = [
        { month: "Oct", expected: 850000, collected: 720000 },
        { month: "Nov", expected: 200000, collected: 185000 },
        { month: "Déc", expected: 350000, collected: 275000 },
        { month: "Jan", expected: 825000, collected: 425000 },
        { month: "Fév", expected: 150000, collected: 100000 },
        { month: "Mar", expected: 450000, collected: 0 },
      ];

      return {
        total_expected, total_collected, total_pending, overdue_count,
        collection_rate, paid_count, partial_count, pending_count,
        by_type, by_class, monthly,
      };
    }
    return apiClient.get("/payments/stats/");
  },

  async getDefaulters(): Promise<{
    student_id: string;
    student_name: string;
    class_name: string;
    total_due: number;
    total_paid: number;
    total_remaining: number;
    overdue_items: Payment[];
  }[]> {
    if (USE_MOCK) {
      const overduePayments = localPayments.filter(p => p.status === "overdue" || (p.status === "partial" && new Date(p.due_date) < new Date()));
      const studentMap = new Map<string, Payment[]>();
      overduePayments.forEach(p => {
        const list = studentMap.get(p.student_id) || [];
        list.push(p);
        studentMap.set(p.student_id, list);
      });
      return Array.from(studentMap.entries()).map(([student_id, items]) => ({
        student_id,
        student_name: items[0].student_name,
        class_name: items[0].class_name,
        total_due: items.reduce((s, p) => s + p.amount, 0),
        total_paid: items.reduce((s, p) => s + p.amount_paid, 0),
        total_remaining: items.reduce((s, p) => s + (p.amount - p.amount_paid), 0),
        overdue_items: items,
      })).sort((a, b) => b.total_remaining - a.total_remaining);
    }
    return apiClient.get("/payments/defaulters/");
  },

  // Parent-facing: simulate online payment
  async payOnline(data: { payment_id: string; amount: number; method: string }): Promise<{ payment: Payment; receipt: PaymentReceipt }> {
    // In real app, this would go through Stripe/payment gateway
    return this.recordPayment({ payment_id: data.payment_id, amount: data.amount });
  },

  async getStudentFeesSummary(studentId: string): Promise<{
    total_due: number;
    total_paid: number;
    total_remaining: number;
    payments: Payment[];
    receipts: PaymentReceipt[];
  }> {
    if (USE_MOCK) {
      const payments = localPayments.filter(p => p.student_id === studentId);
      const receiptPaymentIds = new Set(payments.map(p => p.id));
      const receipts = localReceipts.filter(r => receiptPaymentIds.has(r.payment_id));
      return {
        total_due: payments.reduce((s, p) => s + p.amount, 0),
        total_paid: payments.reduce((s, p) => s + p.amount_paid, 0),
        total_remaining: payments.reduce((s, p) => s + (p.amount - p.amount_paid), 0),
        payments,
        receipts,
      };
    }
    return apiClient.get(`/payments/student-summary/${studentId}/`);
  },
};

// Simulate email sending (mock — replace with real backend call later)
async function simulateEmailSend(payment: Payment, receipt: PaymentReceipt): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 500));
  const parentEmail = getParentEmail(payment.student_name);
  console.log(
    `📧 [SIMULATION] Email envoyé à ${parentEmail} — Reçu ${receipt.receipt_number} (${new Intl.NumberFormat("fr-FR").format(receipt.amount)} FCFA) pour ${payment.label} de ${payment.student_name}`
  );
}

function getParentEmail(studentName: string): string {
  const emailMap: Record<string, string> = {
    "Aminata Diallo": "parent.diallo@email.com",
    "Moussa Traoré": "parent.traore@email.com",
    "Sophie Martin": "parent.martin@email.com",
    "Youssef Benali": "parent.benali@email.com",
    "Léa Dupont": "parent.dupont@email.com",
    "Oumar Sy": "parent.sy@email.com",
    "Chloé Bernard": "parent.bernard@email.com",
    "Karim Haddad": "parent.haddad@email.com",
  };
  return emailMap[studentName] || "parent@email.com";
}

export { simulateEmailSend, getParentEmail };
