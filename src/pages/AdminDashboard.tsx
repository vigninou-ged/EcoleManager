import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Users, GraduationCap, BookOpen, AlertTriangle, Search, Eye, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import StatCard from "@/components/StatCard";
import { useTenantData } from "@/hooks/useTenantData";
import {
  computeSubjectAverages,
  computeGeneralAverage,
  computeRankings,
  type SubjectWithCoef,
} from "@/lib/academicEngine";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AdminDashboard() {
  const { students, teachers, absences, classes, subjects, evaluations } = useTenantData();
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");

  const subjectsWithCoef: SubjectWithCoef[] = subjects.map(s => ({
    id: s.id, name: s.name, coefficient: s.coefficient,
  }));

  const filteredStudents = students.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchClass = classFilter === "all" || s.class === classFilter;
    return matchSearch && matchClass;
  });

  // Compute weighted averages for all students
  const studentAverages = useMemo(() =>
    students.map(s => ({
      student_id: s.id,
      moyenne: computeGeneralAverage(computeSubjectAverages(evaluations as any, subjectsWithCoef, s.id)),
    })),
    [students, evaluations, subjectsWithCoef]
  );

  const getAvg = (sid: string) => studentAverages.find(sa => sa.student_id === sid)?.moyenne || 0;

  // Rankings per class
  const classRankings = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeRankings>>();
    classes.forEach(c => {
      const classStudents = students.filter(s => s.class === c);
      const avgs = classStudents.map(s => ({
        student_id: s.id,
        moyenne: getAvg(s.id),
      }));
      map.set(c, computeRankings(avgs));
    });
    return map;
  }, [classes, students, studentAverages]);

  const getRank = (sid: string, cls: string) => {
    return classRankings.get(cls)?.find(r => r.student_id === sid)?.rank || "-";
  };

  // Chart data
  const avgByClass = classes.map(c => {
    const classAvgs = students.filter(s => s.class === c).map(s => getAvg(s.id));
    const avg = classAvgs.length ? Math.round((classAvgs.reduce((a, b) => a + b, 0) / classAvgs.length) * 100) / 100 : 0;
    return { class: c, moyenne: avg };
  });

  const absencesByClass = classes.map(c => {
    const classStudentIds = students.filter(s => s.class === c).map(s => s.id);
    return { class: c, absences: absences.filter(a => classStudentIds.includes(a.studentId)).length };
  });

  return (
    <DashboardLayout role="directeur">
      <div className="space-y-8">
        <div>
          <h1 className="page-header">Dashboard Administration</h1>
          <p className="page-subtitle">Vue d'ensemble de l'établissement</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Élèves" value={students.length} icon={GraduationCap} trend="+3 ce mois" trendUp />
          <StatCard title="Enseignants" value={teachers.length} icon={BookOpen} />
          <StatCard title="Absences" value={absences.length} icon={AlertTriangle} trend="+2 cette semaine" trendUp={false} />
          <StatCard title="Classes" value={classes.length} icon={Users} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Moyenne pondérée par classe</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={avgByClass}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="class" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="moyenne" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Absences par classe</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={absencesByClass}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="class" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="absences" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Teachers */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Enseignants</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Nom</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classes</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Email</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map(t => (
                  <tr key={t.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                    <td className="py-3 px-2 font-medium text-foreground">{t.name}</td>
                    <td className="py-3 px-2 text-muted-foreground">{t.subject}</td>
                    <td className="py-3 px-2 text-muted-foreground">{t.classes.join(", ")}</td>
                    <td className="py-3 px-2 text-muted-foreground">{t.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Students with ranking */}
        <div className="glass-card p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <h3 className="font-semibold text-foreground">Gestion des élèves</h3>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Rechercher un élève..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 w-full sm:w-60" />
              </div>
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Classe" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Nom</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classe</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Moyenne</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Rang</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Absences</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">Aucun élève trouvé</td></tr>
                ) : (
                  filteredStudents.map(s => {
                    const avg = getAvg(s.id);
                    const absCount = absences.filter(a => a.studentId === s.id).length;
                    const rank = getRank(s.id, s.class);
                    return (
                      <tr key={s.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                        <td className="py-3 px-2 font-medium text-foreground">{s.name}</td>
                        <td className="py-3 px-2">
                          <span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs font-medium">{s.class}</span>
                        </td>
                        <td className="py-3 px-2 font-medium text-foreground">{avg}/20</td>
                        <td className="py-3 px-2">
                          <span className="inline-flex items-center gap-1 text-sm">
                            <Trophy className="w-3 h-3 text-yellow-500" /> {rank}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-muted-foreground">{absCount}</td>
                        <td className="py-3 px-2">
                          <div className="flex gap-1">
                            <Link to={`/student/${s.id}`}>
                              <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                            </Link>
                            <Link to={`/report/${s.id}`}>
                              <Button variant="ghost" size="sm"><BookOpen className="w-4 h-4" /></Button>
                            </Link>
                          </div>
                        </td>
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
