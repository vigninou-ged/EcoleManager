import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Payment, PaymentReceipt } from "@/api/types";

const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n) + " FCFA";

export interface ReceiptData {
  receipt: PaymentReceipt;
  payment: Payment;
  schoolName: string;
  schoolAddress?: string;
}

export function generateReceiptPdf(data: ReceiptData): jsPDF {
  const { receipt, payment, schoolName, schoolAddress } = data;
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const w = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(59, 91, 219);
  doc.rect(0, 0, w, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(schoolName, w / 2, 12, { align: "center" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  if (schoolAddress) doc.text(schoolAddress, w / 2, 18, { align: "center" });
  doc.text("REÇU DE PAIEMENT", w / 2, 24, { align: "center" });

  // Receipt info
  doc.setTextColor(60, 60, 60);
  doc.setFontSize(10);
  let y = 36;

  doc.setFont("helvetica", "bold");
  doc.text(`N° ${receipt.receipt_number}`, 12, y);
  doc.setFont("helvetica", "normal");
  doc.text(`Date: ${new Date(receipt.generated_at).toLocaleDateString("fr-FR")}`, w - 12, y, { align: "right" });

  y += 10;
  doc.setDrawColor(200, 200, 200);
  doc.line(12, y, w - 12, y);
  y += 8;

  // Student info table
  const infoRows = [
    ["Élève", payment.student_name],
    ["Classe", payment.class_name],
    ["Nature des frais", payment.label],
    ["Type", getTypeLabel(payment.type)],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    head: [],
    body: infoRows,
    theme: "plain",
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 45, textColor: [100, 100, 100] },
      1: { textColor: [30, 30, 30] },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Amount table
  autoTable(doc, {
    startY: y,
    margin: { left: 12, right: 12 },
    head: [["Description", "Montant"]],
    body: [
      ["Montant total dû", fmt(payment.amount)],
      ["Montant payé ce reçu", fmt(receipt.amount)],
      ["Total payé à ce jour", fmt(payment.amount_paid)],
      ["Reste à payer", fmt(Math.max(0, payment.amount - payment.amount_paid))],
    ],
    theme: "striped",
    headStyles: { fillColor: [59, 91, 219], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 10 },
    styles: { fontSize: 10, cellPadding: 4 },
    columnStyles: {
      1: { halign: "right", fontStyle: "bold" },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 12;

  // Status
  const isPaid = payment.amount_paid >= payment.amount;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(isPaid ? 34 : 200, isPaid ? 139 : 120, isPaid ? 34 : 0);
  doc.text(isPaid ? "✓ SOLDÉ" : "PAIEMENT PARTIEL", w / 2, y, { align: "center" });

  y += 14;
  doc.setDrawColor(200, 200, 200);
  doc.line(12, y, w - 12, y);
  y += 8;

  // Signature line
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "normal");
  doc.text("Cachet et signature de l'établissement", w - 12, y + 20, { align: "right" });
  doc.line(w - 70, y + 22, w - 12, y + 22);

  // Footer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text("Ce reçu est généré automatiquement par ÉcoleManager.", w / 2, pageH - 8, { align: "center" });
  doc.text(`Imprimé le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR")}`, w / 2, pageH - 4, { align: "center" });

  return doc;
}

export function downloadReceipt(data: ReceiptData) {
  const doc = generateReceiptPdf(data);
  doc.save(`Recu_${data.receipt.receipt_number}.pdf`);
}

export function openReceiptPreview(data: ReceiptData) {
  const doc = generateReceiptPdf(data);
  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
}

function getTypeLabel(type: string): string {
  const map: Record<string, string> = {
    tuition: "Scolarité",
    registration: "Inscription",
    transport: "Transport",
    canteen: "Cantine",
    other: "Autre",
  };
  return map[type] || type;
}
