import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";
import { useAuth } from "@/contexts/AuthContext";
import { useSchool } from "@/contexts/SchoolContext";
import { studentCards, type StudentCardRecord } from "@/data/studentCardsData";
import type { SchoolInfo } from "@/components/student-cards/generateCardPdf";
import { canAccessStudent } from "@/lib/accessControl";
import { auditLogger } from "@/lib/auditLogger";

import {
  computeSubjectAverages,
  computeGeneralAverage,
  computeRankings,
  getDeliberationStatus,
  type SubjectWithCoef,
} from "@/lib/academicEngine";

import StudentProfileEditor from "@/components/student-profile/StudentProfileEditor";
import StudentSummaryCards from "@/components/student-profile/StudentSummaryCards";
import SubjectAveragesTable from "@/components/student-profile/SubjectAveragesTable";
import StudentCharts from "@/components/student-profile/StudentCharts";
import { EvaluationsTable, AbsencesTable } from "@/components/student-profile/StudentDetailTables";

export default function StudentProfile() {
  const { id: rawId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { currentSchool } = useSchool();
  // 🔒 Données strictement filtrées par tenant (école courante)
  const { students, subjects, evaluations, absences, teachers } = useTenantData();

  const schoolInfo: SchoolInfo = {
    name: currentSchool?.name || "ÉcoleManager",
    directorName: currentSchool?.directorName || "",
    directorTitle: currentSchool?.directorTitle || "",
    contactEmail: currentSchool?.contactEmail || "",
    contactPhone: currentSchool?.contactPhone || "",
    logoUrl: currentSchool?.logoUrl,
    signatureUrl: currentSchool?.signatureUrl,
  };

  const [termFilter, setTermFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [localCard, setLocalCard] = useState<StudentCardRecord | null>(null);

  const isOwnProfile = rawId === "me" && user?.role === "eleve";

  const id = useMemo(() => {
    if (rawId === "me" && user?.role === "eleve") {
      return students.find(s => s.email === user.email)?.id || rawId;
    }
    return rawId;
  }, [rawId, user]);

  const student = students.find(s => s.id === id);

  // Init card data
  useMemo(() => {
    if (student) {
      const card = studentCards.find(c => c.studentId === student.id);
      if (card) setLocalCard({ ...card });
    }
  }, [student?.id]);

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id, name: s.name, coefficient: s.coefficient,
  }));

  const term = termFilter !== "all" ? parseInt(termFilter) : undefined;
  const studentAbsences = student ? absences.filter(a => a.studentId === student.id) : [];

  // Academic calculations
  const subjectAvgs = useMemo(
    () => student ? computeSubjectAverages(evaluations, subjectsWithCoef, student.id, term) : [],
    [student?.id, term]
  );
  const moyenneGenerale = computeGeneralAverage(subjectAvgs);
  const { status } = getDeliberationStatus(moyenneGenerale);

  // Ranking
  const classStudents = student ? students.filter(s => s.class === student.class) : [];
  const classAverages = classStudents.map(s => ({
    student_id: s.id,
    moyenne: computeGeneralAverage(computeSubjectAverages(evaluations, subjectsWithCoef, s.id, term)),
  }));
  const rankings = computeRankings(classAverages);
  const rank = student ? (rankings.find(r => r.student_id === student.id)?.rank || 0) : 0;

  // Chart data
  const termEvolution = student ? [1, 2, 3].map(t => {
    const moy = computeGeneralAverage(computeSubjectAverages(evaluations, subjectsWithCoef, student.id, t));
    return { trimestre: `T${t}`, moyenne: moy || null };
  }).filter(t => t.moyenne !== null && t.moyenne > 0) : [];

  const subjectPerformance = subjectAvgs.map(sa => ({
    subject: sa.subject_name, interro: sa.moyenne_interrogation, devoir: sa.moyenne_devoir, moyenne: sa.moyenne_matiere,
  }));

  const absencesByTerm = [
    { trimestre: "T1", absences: studentAbsences.filter(a => a.date < "2026-01-01").length },
    { trimestre: "T2", absences: studentAbsences.filter(a => a.date >= "2026-01-01" && a.date < "2026-04-01").length },
    { trimestre: "T3", absences: studentAbsences.filter(a => a.date >= "2026-04-01").length },
  ];

  // Filtered evaluations
  const studentEvals = student ? evaluations.filter(e => {
    if (e.student_id !== student.id) return false;
    if (termFilter !== "all" && e.term !== parseInt(termFilter)) return false;
    if (subjectFilter !== "all" && e.subject_id !== subjectFilter) return false;
    return true;
  }) : [];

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

  // 🔒 Contrôle de propriété intra-tenant : parent → ses enfants, élève → soi-même,
  // enseignant → ses classes affectées. Staff (directeur/censeur/secretaire) → autorisé.
  if (!canAccessStudent(user, student, teachers)) {
    auditLogger.log("UNAUTHORIZED_ACCESS", `Accès refusé au profil élève ${student.name}`, {
      userId: user?.id,
      userRole: user?.role,
      metadata: { studentId: student.id, route: "/students/:id" },
    });
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>Accès refusé : vous n'êtes pas autorisé à consulter ce profil.</p>
          <Link to="/"><Button variant="outline" className="mt-4">Retour</Button></Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/admin">
              <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4" /></Button>
            </Link>
            <div>
              <h1 className="page-header">{student.name}</h1>
              <p className="page-subtitle">{student.class} • Parent : {student.parentName}</p>
            </div>
          </div>
          <Link to={`/report/${student.id}`}>
            <Button variant="outline"><FileText className="w-4 h-4 mr-2" /> Bulletin</Button>
          </Link>
        </div>

        {/* Editable profile (own profile only) */}
        {isOwnProfile && (
          <StudentProfileEditor
            student={student}
            localCard={localCard}
            setLocalCard={setLocalCard}
            schoolInfo={schoolInfo}
          />
        )}

        {/* Summary KPIs */}
        <StudentSummaryCards
          moyenneGenerale={moyenneGenerale}
          rank={rank}
          totalStudents={classStudents.length}
          status={status}
          absencesCount={studentAbsences.length}
          evaluationsCount={evaluations.filter(e => e.student_id === student.id).length}
        />

        {/* Filters */}
        <div className="flex gap-2">
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Trimestre" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Matière" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Subject averages */}
        <SubjectAveragesTable subjectAvgs={subjectAvgs} />

        {/* Charts */}
        <StudentCharts
          termEvolution={termEvolution}
          subjectPerformance={subjectPerformance}
          absencesByTerm={absencesByTerm}
        />

        {/* Detail tables */}
        <EvaluationsTable evaluations={studentEvals} subjects={subjects} />
        <AbsencesTable absences={studentAbsences} />
      </div>
    </DashboardLayout>
  );
}
