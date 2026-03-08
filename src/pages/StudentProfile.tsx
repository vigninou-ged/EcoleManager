import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, FileText, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { students, absences, subjects, evaluations, getStudentAbsences } from "@/data/mockData";
import {
  computeSubjectAverages,
  computeGeneralAverage,
  computeRankings,
  getDeliberationStatus,
  type SubjectWithCoef,
} from "@/lib/academicEngine";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const [termFilter, setTermFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const student = students.find(s => s.id === id);
  if (!student) {
    return (
      <DashboardLayout role="admin">
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <p>Élève non trouvé</p>
          <Link to="/admin"><Button variant="outline" className="mt-4">Retour</Button></Link>
        </div>
      </DashboardLayout>
    );
  }

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id, name: s.name, coefficient: s.coefficient,
  }));

  const term = termFilter !== "all" ? parseInt(termFilter) : undefined;
  const studentAbsences = getStudentAbsences(student.id);

  // Academic calculations
  const subjectAvgs = useMemo(
    () => computeSubjectAverages(evaluations as any, subjectsWithCoef, student.id, term),
    [student.id, term]
  );
  const moyenneGenerale = computeGeneralAverage(subjectAvgs);
  const { status } = getDeliberationStatus(moyenneGenerale);

  // Ranking in class
  const classStudents = students.filter(s => s.class === student.class);
  const classAverages = classStudents.map(s => ({
    student_id: s.id,
    moyenne: computeGeneralAverage(computeSubjectAverages(evaluations as any, subjectsWithCoef, s.id, term)),
  }));
  const rankings = computeRankings(classAverages);
  const rank = rankings.find(r => r.student_id === student.id)?.rank || 0;

  // Charts: evolution by term
  const termEvolution = [1, 2, 3].map(t => {
    const avgs = computeSubjectAverages(evaluations as any, subjectsWithCoef, student.id, t);
    const moy = computeGeneralAverage(avgs);
    return { trimestre: `T${t}`, moyenne: moy || null };
  }).filter(t => t.moyenne !== null && t.moyenne > 0);

  // Performance by subject
  const subjectPerformance = subjectAvgs.map(sa => ({
    subject: sa.subject_name,
    interro: sa.moyenne_interrogation,
    devoir: sa.moyenne_devoir,
    moyenne: sa.moyenne_matiere,
  }));

  // Absences by term
  const absencesByTerm = [
    { trimestre: "T1", absences: studentAbsences.filter(a => a.date < "2026-01-01").length },
    { trimestre: "T2", absences: studentAbsences.filter(a => a.date >= "2026-01-01" && a.date < "2026-04-01").length },
    { trimestre: "T3", absences: studentAbsences.filter(a => a.date >= "2026-04-01").length },
  ];

  // Filter evaluations for table
  const studentEvals = evaluations.filter(e => {
    if (e.student_id !== student.id) return false;
    if (termFilter !== "all" && e.term !== parseInt(termFilter)) return false;
    if (subjectFilter !== "all" && e.subject_id !== subjectFilter) return false;
    return true;
  });

  const statusColor = (s: string) => {
    switch (s) {
      case "ADMIS": return "text-green-600";
      case "AJOURNÉ": return "text-yellow-600";
      case "REFUSÉ": return "text-destructive";
      default: return "";
    }
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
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
            <Button variant="outline">
              <FileText className="w-4 h-4 mr-2" /> Bulletin
            </Button>
          </Link>
        </div>

        {/* Summary with academic data */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Moyenne générale</p>
            <p className="text-3xl font-bold text-foreground mt-1">{moyenneGenerale}/20</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Rang</p>
            <div className="flex items-center gap-2 mt-1">
              <Trophy className="w-5 h-5 text-yellow-500" />
              <p className="text-3xl font-bold text-foreground">{rank}/{classStudents.length}</p>
            </div>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Statut</p>
            <p className={`text-xl font-bold mt-1 ${statusColor(status)}`}>{status}</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Absences</p>
            <p className="text-3xl font-bold text-foreground mt-1">{studentAbsences.length}</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Évaluations</p>
            <p className="text-3xl font-bold text-foreground mt-1">{evaluations.filter(e => e.student_id === student.id).length}</p>
          </div>
        </div>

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

        {/* Subject averages table */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Moyennes par matière</h3>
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
                {subjectAvgs.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune note</td></tr>
                ) : (
                  subjectAvgs.map(sa => (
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
            </table>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Évolution des moyennes</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={termEvolution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Line type="monotone" dataKey="moyenne" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Performance par matière</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={subjectPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="subject" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="interro" fill="hsl(var(--chart-1))" name="Interro" radius={[2, 2, 0, 0]} />
                <Bar dataKey="devoir" fill="hsl(var(--chart-2))" name="Devoir" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Absences par trimestre</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={absencesByTerm}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="absences" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Evaluations detail table */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Détail des évaluations</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Type</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Note</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Date</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Trimestre</th>
                </tr>
              </thead>
              <tbody>
                {studentEvals.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucune évaluation</td></tr>
                ) : (
                  studentEvals.map(e => (
                    <tr key={e.id} className="border-b border-border/50">
                      <td className="py-3 px-2 text-foreground">{subjects.find(s => s.id === e.subject_id)?.name}</td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-1 rounded-md text-xs font-medium ${e.type === "interrogation" ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" : "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"}`}>
                          {e.type === "interrogation" ? "Interro" : "Devoir"}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-semibold text-foreground">{e.grade}/20</td>
                      <td className="py-3 px-2 text-muted-foreground">{e.date}</td>
                      <td className="py-3 px-2"><span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">T{e.term}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Absences */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Absences</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Date</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Motif</th>
                </tr>
              </thead>
              <tbody>
                {studentAbsences.length === 0 ? (
                  <tr><td colSpan={2} className="py-8 text-center text-muted-foreground">Aucune absence</td></tr>
                ) : (
                  studentAbsences.map(a => (
                    <tr key={a.id} className="border-b border-border/50">
                      <td className="py-3 px-2 text-foreground">{a.date}</td>
                      <td className="py-3 px-2 text-muted-foreground">{a.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
