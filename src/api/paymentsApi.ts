import apiClient from "./client";
import type { Payment, CreatePaymentRequest, PaymentReceipt, RecordPaymentRequest, PaginatedResponse } from "./types";
import { students } from "@/data/mockData";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

let localPayments: Payment[] = [
  { id: "pay1", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "tuition", label: "Scolarité T1", amount: 150000, amount_paid: 150000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-05", created_at: "2025-09-01" },
  { id: "pay2", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "tuition", label: "Scolarité T2", amount: 150000, amount_paid: 75000, status: "partial", due_date: "2026-01-01", created_at: "2025-09-01" },
  { id: "pay3", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "tuition", label: "Scolarité T3", amount: 150000, amount_paid: 0, status: "pending", due_date: "2026-04-01", created_at: "2025-09-01" },
  { id: "pay4", student_id: "st1", student_name: "Aminata Diallo", class_name: "6ème A", type: "registration", label: "Frais d'inscription", amount: 50000, amount_paid: 50000, status: "paid", due_date: "2025-09-01", paid_at: "2025-09-02", created_at: "2025-09-01" },
  { id: "pay5", student_id: "st2", student_name: "Moussa Traoré", class_name: "6ème A", type: "tuition", label: "Scolarité T1", amount: 150000, amount_paid: 150000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-10", created_at: "2025-09-01" },
  { id: "pay6", student_id: "st2", student_name: "Moussa Traoré", class_name: "6ème A", type: "tuition", label: "Scolarité T2", amount: 150000, amount_paid: 0, status: "overdue", due_date: "2026-01-01", created_at: "2025-09-01" },
  { id: "pay7", student_id: "st3", student_name: "Sophie Martin", class_name: "6ème B", type: "tuition", label: "Scolarité T1", amount: 150000, amount_paid: 150000, status: "paid", due_date: "2025-10-01", paid_at: "2025-09-28", created_at: "2025-09-01" },
  { id: "pay8", student_id: "st4", student_name: "Youssef Benali", class_name: "5ème A", type: "tuition", label: "Scolarité T1", amount: 175000, amount_paid: 175000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-02", created_at: "2025-09-01" },
  { id: "pay9", student_id: "st4", student_name: "Youssef Benali", class_name: "5ème A", type: "canteen", label: "Cantine T1", amount: 45000, amount_paid: 45000, status: "paid", due_date: "2025-10-01", paid_at: "2025-10-02", created_at: "2025-09-01" },
  { id: "pay10", student_id: "st5", student_name: "Léa Dupont", class_name: "5ème A", type: "tuition", label: "Scolarité T1", amount: 175000, amount_paid: 0, status: "overdue", due_date: "2025-10-01", created_at: "2025-09-01" },
];

let localReceipts: PaymentReceipt[] = [
  { id: "rec1", payment_id: "pay1", receipt_number: "REC-2025-001", amount: 150000, generated_at: "2025-10-05" },
  { id: "rec2", payment_id: "pay4", receipt_number: "REC-2025-002", amount: 50000, generated_at: "2025-09-02" },
  { id: "rec3", payment_id: "pay5", receipt_number: "REC-2025-003", amount: 150000, generated_at: "2025-10-10" },
];

export const paymentsApi = {
  async getAll(params?: { student_id?: string; status?: string; class_name?: string }): Promise<Payment[]> {
    if (USE_MOCK) {
      let result = [...localPayments];
      if (params?.student_id) result = result.filter(p => p.student_id === params.student_id);
      if (params?.status && params.status !== "all") result = result.filter(p => p.status === params.status);
      if (params?.class_name && params.class_name !== "all") result = result.filter(p => p.class_name === params.class_name);
      return result;
    }
    const response = await apiClient.get<PaginatedResponse<Payment>>("/payments/", params as Record<string, string>);
    return response.results ?? (response as unknown as Payment[]);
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

  async recordPayment(data: RecordPaymentRequest): Promise<Payment> {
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
      // Generate receipt
      const receipt: PaymentReceipt = {
        id: `rec_${Date.now()}`,
        payment_id: payment.id,
        receipt_number: `REC-${new Date().getFullYear()}-${String(localReceipts.length + 1).padStart(3, "0")}`,
        amount: data.amount,
        generated_at: new Date().toISOString(),
      };
      localReceipts.push(receipt);
      return { ...payment };
    }
    return apiClient.post<Payment>(`/payments/${data.payment_id}/record_payment/`, { amount: data.amount });
  },

  async getReceipts(paymentId: string): Promise<PaymentReceipt[]> {
    if (USE_MOCK) {
      return localReceipts.filter(r => r.payment_id === paymentId);
    }
    const response = await apiClient.get<PaginatedResponse<PaymentReceipt>>("/payment-receipts/", { payment_id: paymentId });
    return response.results ?? (response as unknown as PaymentReceipt[]);
  },

  async getStats(): Promise<{ total_expected: number; total_collected: number; total_pending: number; overdue_count: number }> {
    if (USE_MOCK) {
      const total_expected = localPayments.reduce((s, p) => s + p.amount, 0);
      const total_collected = localPayments.reduce((s, p) => s + p.amount_paid, 0);
      const total_pending = total_expected - total_collected;
      const overdue_count = localPayments.filter(p => p.status === "overdue").length;
      return { total_expected, total_collected, total_pending, overdue_count };
    }
    return apiClient.get("/payments/stats/");
  },
};
