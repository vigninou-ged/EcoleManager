import jsPDF from "jspdf";
import type { StudentCardRecord } from "@/data/studentCardsData";
import type { Student } from "@/data/mockData";

export interface SchoolInfo {
  name: string;
  directorName: string;
  directorTitle: string;
  contactEmail: string;
  contactPhone: string;
  logoUrl?: string;
  signatureUrl?: string;
}

function renderRecto(doc: jsPDF, student: Student, card: StudentCardRecord, school: SchoolInfo) {
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 86, 54, "F");

  // School logo on recto
  let logoOffset = 5;
  if (school.logoUrl) {
    try {
      doc.addImage(school.logoUrl, "PNG", 4, 2, 8, 8, undefined, "FAST");
      logoOffset = 14;
    } catch { /* skip if logo fails */ }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.text(school.name.toUpperCase(), logoOffset, 7);
  doc.setFontSize(5);
  doc.setFont("helvetica", "normal");
  doc.text("Carte d'identité étudiant", logoOffset, 10.5);

  doc.setFillColor(255, 255, 255, 50);
  doc.roundedRect(5, 14, 16, 20, 1.5, 1.5, "F");
  if (card.photo) {
    try {
      doc.addImage(card.photo, "JPEG", 5.5, 14.5, 15, 19, undefined, "FAST");
    } catch {
      doc.setFontSize(14);
      doc.setTextColor(37, 99, 235);
      doc.text(student.name.charAt(0), 10, 27);
      doc.setTextColor(255, 255, 255);
    }
  } else {
    doc.setFontSize(14);
    doc.setTextColor(37, 99, 235);
    doc.text(student.name.charAt(0), 10, 27);
    doc.setTextColor(255, 255, 255);
  }

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text(student.name, 25, 18);

  doc.setFontSize(6);
  doc.setFont("helvetica", "normal");
  doc.text(`N° ${card.studentNumber}`, 25, 22);
  doc.text(`Classe : ${student.class}`, 25, 26);
  doc.text(`Né(e) : ${new Date(card.dateOfBirth).toLocaleDateString("fr-FR")}`, 25, 30);

  doc.setFontSize(4.5);
  doc.setTextColor(200, 220, 255);
  doc.text(`Carte N° ${card.cardNumber}`, 5, 50);
  doc.text(`Émise le ${card.issuedAt ? new Date(card.issuedAt).toLocaleDateString("fr-FR") : "N/A"}`, 5, 52.5);

  const usageLabels = card.cardUsages.map(u =>
    u === "access" ? "Accès" : u === "library" ? "Biblio" : u === "canteen" ? "Cantine" : "ID"
  );
  doc.text(usageLabels.join(" • "), 50, 50);
}

function renderVerso(doc: jsPDF, school: SchoolInfo) {
  doc.setFillColor(30, 64, 175);
  doc.rect(0, 0, 86, 54, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.text(school.name.toUpperCase(), 43, 7, { align: "center" });
  doc.setFontSize(4.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(200, 220, 255);
  doc.text("Établissement d'enseignement privé", 43, 11, { align: "center" });

  doc.setDrawColor(100, 160, 255);
  doc.setLineWidth(0.3);
  doc.line(10, 14, 76, 14);

  // Director
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(5);
  doc.setFont("helvetica", "normal");
  doc.text(school.directorTitle || "Le Directeur d'Établissement", 43, 20, { align: "center" });

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text(school.directorName, 43, 26, { align: "center" });

  // Stamp (cachet) with logo
  doc.setDrawColor(100, 180, 255);
  doc.setLineWidth(0.4);
  doc.circle(25, 38, 8);
  doc.circle(25, 38, 6.5);

  if (school.logoUrl) {
    try {
      // Place logo inside stamp circle
      doc.addImage(school.logoUrl, "PNG", 21.5, 34.5, 7, 7, undefined, "FAST");
    } catch { /* fallback to text */ }
  }

  doc.setFontSize(3.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(100, 180, 255);
  doc.text(school.name.toUpperCase(), 25, 33, { align: "center" });
  doc.setFontSize(3);
  doc.setFont("helvetica", "normal");
  doc.text("DIRECTION", 25, 44, { align: "center" });
  doc.text("★ OFFICIEL ★", 25, 46, { align: "center" });

  // Signature
  doc.setTextColor(200, 220, 255);
  doc.setFontSize(4);
  doc.text("Signature :", 50, 33);

  if (school.signatureUrl) {
    try {
      doc.addImage(school.signatureUrl, "PNG", 50, 34, 26, 10, undefined, "FAST");
    } catch { /* fallback to line signature */ }
  } else {
    doc.setDrawColor(220, 230, 255);
    doc.setLineWidth(0.3);
    const sx = 52;
    const sy = 38;
    doc.line(sx, sy, sx + 5, sy - 2);
    doc.line(sx + 5, sy - 2, sx + 8, sy + 1);
    doc.line(sx + 8, sy + 1, sx + 12, sy - 1);
    doc.line(sx + 12, sy - 1, sx + 16, sy);
    doc.line(sx + 16, sy, sx + 20, sy - 2);
    doc.line(sx + 20, sy - 2, sx + 24, sy + 1);
    doc.line(sx, sy + 2, sx + 24, sy + 2);
  }

  // Footer
  doc.setDrawColor(100, 160, 255);
  doc.line(10, 47, 76, 47);
  doc.setTextColor(160, 190, 255);
  doc.setFontSize(3.5);
  doc.setFont("helvetica", "normal");
  doc.text("Cette carte est propriété de l'établissement — En cas de perte, veuillez la retourner.", 43, 50.5, { align: "center" });
  doc.text(`Contact : ${school.contactEmail} • Tél : ${school.contactPhone}`, 43, 53, { align: "center" });
}

export function generateCardPdf(student: Student, card: StudentCardRecord, school: SchoolInfo) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [86, 54] });
  renderRecto(doc, student, card, school);
  doc.addPage([86, 54], "landscape");
  renderVerso(doc, school);
  doc.save(`carte_${student.name.replace(/\s+/g, "_")}.pdf`);
}

export function generateBatchCardsPdf(items: { student: Student; card: StudentCardRecord }[], school: SchoolInfo) {
  if (items.length === 0) return;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [86, 54] });
  items.forEach((item, i) => {
    if (i > 0) doc.addPage([86, 54], "landscape");
    renderRecto(doc, item.student, item.card, school);
    doc.addPage([86, 54], "landscape");
    renderVerso(doc, school);
  });
  doc.save(`cartes_lot_${new Date().toISOString().slice(0, 10)}.pdf`);
}
