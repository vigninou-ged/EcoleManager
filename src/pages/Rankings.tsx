import { useState, useMemo } from "react";
import { Trophy } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";
import {
  computeSubjectAverages,
  computeGeneralAverage,
  computeRankings,
  type SubjectWithCoef,
} from "@/lib/academicEngine";

export default function Rankings() {
  const { students, classes, subjects, evaluations } = useTenantData();
  const [classFilter, setClassFilter] = useState("all");
  const [termFilter, setTermFilter] = useState("all");

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id,
    name: s.name,
    coefficient: s.coefficient,
  }));

  const term = termFilter !== "all" ? parseInt(termFilter) : undefined;

  const filteredStudents = useMemo(() =>
    classFilter === "all" ? students : students.filter(s => s.class === classFilter),
    [classFilter, students]
  );

  const studentAverages = useMemo(() =>
    filteredStudents.map(s => {
      const subjectAvgs = computeSubjectAverages(evaluations as any, subjectsWithCoef, s.id, term);
      return {
        student_id: s.id,
        student_name: s.name,
        class_name: s.class,
        moyenne: computeGeneralAverage(subjectAvgs),
      };
    }),
    [filteredStudents, term, subjectsWithCoef, evaluations]
  );

  const rankings = computeRankings(studentAverages);

  const medalColor = (rank: number) => {
    if (rank === 1) return "text-yellow-500";
    if (rank === 2) return "text-gray-400";
    if (rank === 3) return "text-amber-700";
    return "text-muted-foreground";
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="page-header">Classement des élèves</h1>
          <p className="page-subtitle">Classement par moyenne générale pondérée</p>
        </div>

        <div className="flex gap-2">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Classe" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Trimestre" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Annuel</SelectItem>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Top 3 cards */}
        {rankings.length >= 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {rankings.slice(0, 3).map((r, idx) => (
              <div key={r.student_id} className="glass-card p-6 text-center">
                <Trophy className={`w-8 h-8 mx-auto mb-2 ${medalColor(idx + 1)}`} />
                <p className="font-bold text-lg text-foreground">{studentAverages.find(sa => sa.student_id === r.student_id)?.student_name}</p>
                <p className="text-sm text-muted-foreground">{studentAverages.find(sa => sa.student_id === r.student_id)?.class_name}</p>
                <p className="text-2xl font-bold text-primary mt-2">{r.moyenne}/20</p>
                <p className="text-xs text-muted-foreground mt-1">Rang #{r.rank}</p>
              </div>
            ))}
          </div>
        )}

        {/* Full table */}
        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Rang</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Élève</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classe</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Moyenne</th>
                </tr>
              </thead>
              <tbody>
                {rankings.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">Aucun classement disponible</td></tr>
                ) : (
                  rankings.map(r => {
                    const sa = studentAverages.find(s => s.student_id === r.student_id);
                    return (
                      <tr key={r.student_id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                        <td className="py-3 px-2">
                          <span className={`font-bold ${medalColor(r.rank)}`}>#{r.rank}</span>
                        </td>
                        <td className="py-3 px-2 font-medium text-foreground">{sa?.student_name}</td>
                        <td className="py-3 px-2">
                          <span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">{sa?.class_name}</span>
                        </td>
                        <td className="py-3 px-2 font-semibold text-foreground">{r.moyenne}/20</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
