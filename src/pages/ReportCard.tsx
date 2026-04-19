import { useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";
import { useAuth } from "@/contexts/AuthContext";
import { canAccessStudent } from "@/lib/accessControl";
import { auditLogger } from "@/lib/auditLogger";
import {
  computeSubjectAverages,
  computeGeneralAverage,
  computeRankings,
  getDeliberationStatus,
  type SubjectWithCoef,
} from "@/lib/academicEngine";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function ReportCard() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { students, subjects, evaluations, teachers } = useTenantData();
  const student = students.find(s => s.id === id);

  if (!student) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>Élève non trouvé</p>
          <Link to="/admin"><Button variant="outline" className="mt-4">Retour</Button></Link>
        </div>
      </DashboardLayout>
    );
  }

  // 🔒 Contrôle de propriété intra-tenant sur le bulletin
  if (!canAccessStudent(user, student, teachers)) {
    auditLogger.log("UNAUTHORIZED_ACCESS", `Accès refusé au bulletin de ${student.name}`, {
      userId: user?.id,
      userRole: user?.role,
      metadata: { studentId: student.id, route: "/report/:id" },
    });
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>Accès refusé : vous n'êtes pas autorisé à consulter ce bulletin.</p>
          <Link to="/"><Button variant="outline" className="mt-4">Retour</Button></Link>
        </div>
      </DashboardLayout>
    );
  }

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id,
    name: s.name,
    coefficient: s.coefficient,
  }));

  // Compute per-term and annual data
  const terms = [1, 2, 3] as const;
  const termData = terms.map(term => {
    const subjectAvgs = computeSubjectAverages(evaluations, subjectsWithCoef, student.id, term);
    const moyenne = computeGeneralAverage(subjectAvgs);
    return { term, subjectAvgs, moyenne };
  });

  const annualSubjectAvgs = computeSubjectAverages(evaluations, subjectsWithCoef, student.id);
  const moyenneGenerale = computeGeneralAverage(annualSubjectAvgs);
  const { status, comment } = getDeliberationStatus(moyenneGenerale);

  // Ranking among class
  const classStudents = students.filter(s => s.class === student.class);
  const classAverages = classStudents.map(s => ({
    student_id: s.id,
    moyenne: computeGeneralAverage(computeSubjectAverages(evaluations, subjectsWithCoef, s.id)),
  }));
  const rankings = computeRankings(classAverages);
  const rank = rankings.find(r => r.student_id === student.id)?.rank || 0;

  const generatePDF = () => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("Bulletin Scolaire", 105, 20, { align: "center" });

    doc.setFontSize(12);
    doc.text(`Élève : ${student.name}`, 20, 35);
    doc.text(`Classe : ${student.class}`, 20, 42);
    doc.text(`Parent : ${student.parentName}`, 20, 49);
    doc.text(`Année scolaire : 2025-2026`, 20, 56);
    doc.text(`Rang : ${rank}/${classStudents.length}`, 130, 35);
    doc.text(`Moyenne : ${moyenneGenerale}/20`, 130, 42);
    doc.text(`Décision : ${status}`, 130, 49);

    const tableBody = annualSubjectAvgs.map(sa => [
      sa.subject_name,
      String(sa.coefficient),
      `${sa.moyenne_interrogation}/20`,
      `${sa.moyenne_devoir}/20`,
      `${sa.moyenne_matiere}/20`,
    ]);

    autoTable(doc, {
      startY: 65,
      head: [["Matière", "Coef.", "Moy. Interro", "Moy. Devoir", "Moy. Matière"]],
      body: tableBody,
      theme: "grid",
      headStyles: { fillColor: [59, 130, 246] },
    });

    const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY || 120;
    doc.setFontSize(14);
    doc.text(`Moyenne générale : ${moyenneGenerale}/20`, 20, finalY + 15);
    doc.text(`Rang : ${rank}/${classStudents.length}`, 20, finalY + 25);
    doc.text(`Décision : ${status}`, 20, finalY + 35);
    doc.setFontSize(10);
    doc.text(comment, 20, finalY + 45);

    doc.save(`bulletin_${student.name.replace(/\s/g, "_")}.pdf`);
  };

  const generateTranscript = () => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("Relevé de Notes", 105, 20, { align: "center" });

    doc.setFontSize(12);
    doc.text(`Élève : ${student.name}`, 20, 35);
    doc.text(`Classe : ${student.class}`, 20, 42);

    let startY = 55;
    terms.forEach(term => {
      const td = termData.find(t => t.term === term)!;
      if (td.subjectAvgs.length === 0) return;

      doc.setFontSize(12);
      doc.text(`Trimestre ${term}`, 20, startY);

      autoTable(doc, {
        startY: startY + 5,
        head: [["Matière", "Coef.", "Moy. Interro", "Moy. Devoir", "Moy. Matière"]],
        body: td.subjectAvgs.map(sa => [
          sa.subject_name, String(sa.coefficient),
          `${sa.moyenne_interrogation}`, `${sa.moyenne_devoir}`, `${sa.moyenne_matiere}`,
        ]),
        theme: "grid",
        headStyles: { fillColor: [100, 116, 139] },
      });

      startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    });

    doc.save(`releve_${student.name.replace(/\s/g, "_")}.pdf`);
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "ADMIS": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "AJOURNÉ": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "REFUSÉ": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      default: return "";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-3xl mx-auto">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to={`/student/${student.id}`}>
              <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4" /></Button>
            </Link>
            <div>
              <h1 className="page-header">Bulletin Scolaire</h1>
              <p className="page-subtitle">{student.name} — {student.class}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={generatePDF}>
              <Download className="w-4 h-4 mr-2" /> Bulletin PDF
            </Button>
            <Button variant="outline" onClick={generateTranscript}>
              <FileText className="w-4 h-4 mr-2" /> Relevé de notes
            </Button>
          </div>
        </div>

        {/* Student info + deliberation */}
        <div className="glass-card p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div>
              <p className="text-sm text-muted-foreground">Élève</p>
              <p className="font-semibold text-foreground">{student.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Classe</p>
              <p className="font-semibold text-foreground">{student.class}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Rang</p>
              <p className="font-semibold text-foreground">{rank}/{classStudents.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Décision</p>
              <span className={`inline-block px-2 py-1 rounded-md text-xs font-medium ${statusColor(status)}`}>{status}</span>
            </div>
          </div>

          {/* Grades table with coefficients */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Coef.</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Moy. Interro</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Moy. Devoir</th>
                  <th className="text-center py-3 px-2 text-muted-foreground font-medium">Moy. Matière</th>
                </tr>
              </thead>
              <tbody>
                {annualSubjectAvgs.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune note disponible</td></tr>
                ) : (
                  annualSubjectAvgs.map(sa => (
                    <tr key={sa.subject_id} className="border-b border-border/50">
                      <td className="py-3 px-2 text-foreground font-medium">{sa.subject_name}</td>
                      <td className="py-3 px-2 text-center"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">×{sa.coefficient}</span></td>
                      <td className="py-3 px-2 text-center text-foreground">{sa.moyenne_interrogation}/20</td>
                      <td className="py-3 px-2 text-center text-foreground">{sa.moyenne_devoir}/20</td>
                      <td className="py-3 px-2 text-center font-semibold text-primary">{sa.moyenne_matiere}/20</td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border">
                  <td colSpan={4} className="py-3 px-2 font-bold text-foreground">Moyenne générale</td>
                  <td className="py-3 px-2 text-center font-bold text-primary text-lg">{moyenneGenerale}/20</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="mt-4 p-3 rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">{comment}</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
