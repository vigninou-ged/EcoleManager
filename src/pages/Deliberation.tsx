import { useState, useMemo } from "react";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { useValidateDeliberation, useDeliberations } from "@/hooks/useApi";
import { useTenantData } from "@/hooks/useTenantData";
import {
  computeSubjectAverages,
  computeGeneralAverage,
  getDeliberationStatus,
  computeRankings,
  type SubjectWithCoef,
} from "@/lib/academicEngine";
import { toast } from "sonner";

export default function Deliberation() {
  const { students, classes, subjects, evaluations } = useTenantData();
  const [classFilter, setClassFilter] = useState(classes[0] || "");
  const [termFilter, setTermFilter] = useState("1");

  const { data: deliberationRecords = [] } = useDeliberations();
  const validateDelib = useValidateDeliberation();

  const term = parseInt(termFilter);
  const classStudents = useMemo(() => students.filter(s => s.class === classFilter), [classFilter, students]);

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id,
    name: s.name,
    coefficient: s.coefficient,
  }));

  const studentResults = useMemo(() => {
    return classStudents.map(s => {
      const subjectAvgs = computeSubjectAverages(evaluations as any, subjectsWithCoef, s.id, term);
      const moyenne = computeGeneralAverage(subjectAvgs);
      const { status, comment } = getDeliberationStatus(moyenne);
      return {
        student_id: s.id,
        student_name: s.name,
        class_name: s.class,
        moyenne,
        status,
        comment,
      };
    });
  }, [classStudents, term, subjectsWithCoef, evaluations]);

  const rankings = useMemo(() =>
    computeRankings(studentResults.map(r => ({ student_id: r.student_id, moyenne: r.moyenne }))),
    [studentResults]
  );

  const resultsWithRank = studentResults.map(r => ({
    ...r,
    rank: rankings.find(rk => rk.student_id === r.student_id)?.rank || 0,
  })).sort((a, b) => a.rank - b.rank);

  const isValidated = deliberationRecords.some(
    d => d.class_name === classFilter && d.term === term && d.validated
  );

  const statusIcon = (status: string) => {
    switch (status) {
      case "ADMIS": return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "AJOURNÉ": return <Clock className="w-4 h-4 text-yellow-500" />;
      case "REFUSÉ": return <XCircle className="w-4 h-4 text-destructive" />;
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "ADMIS": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "AJOURNÉ": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "REFUSÉ": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      default: return "";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-header">Délibération</h1>
            <p className="page-subtitle">Conseil de classe et validation des résultats</p>
          </div>
          {!isValidated && (
            <Button
              onClick={() => validateDelib.mutate({ className: classFilter, term })}
              disabled={validateDelib.isPending}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Valider la délibération
            </Button>
          )}
          {isValidated && (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 text-sm font-medium">
              <CheckCircle className="w-4 h-4" /> Délibération validée
            </span>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Admis</p>
            <p className="text-3xl font-bold text-green-600">{resultsWithRank.filter(r => r.status === "ADMIS").length}</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Ajournés</p>
            <p className="text-3xl font-bold text-yellow-600">{resultsWithRank.filter(r => r.status === "AJOURNÉ").length}</p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-muted-foreground">Refusés</p>
            <p className="text-3xl font-bold text-destructive">{resultsWithRank.filter(r => r.status === "REFUSÉ").length}</p>
          </div>
        </div>

        {/* Results table */}
        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Rang</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Élève</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Moyenne</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Statut</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Commentaire</th>
                </tr>
              </thead>
              <tbody>
                {resultsWithRank.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Aucun élève dans cette classe</td></tr>
                ) : (
                  resultsWithRank.map(r => (
                    <tr key={r.student_id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                      <td className="py-3 px-2 font-bold text-foreground">{r.rank}</td>
                      <td className="py-3 px-2 font-medium text-foreground">{r.student_name}</td>
                      <td className="py-3 px-2 font-semibold text-foreground">{r.moyenne}/20</td>
                      <td className="py-3 px-2">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${statusColor(r.status)}`}>
                          {statusIcon(r.status)} {r.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground text-xs">{r.comment}</td>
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
