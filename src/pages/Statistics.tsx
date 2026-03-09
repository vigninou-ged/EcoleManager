import { useState, useMemo } from "react";
import { BarChart3, TrendingUp, Users, AlertTriangle, GraduationCap, BookOpen, CheckCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import StatCard from "@/components/StatCard";
import { useTenantData } from "@/hooks/useTenantData";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  AreaChart, Area
} from "recharts";

export default function Statistics() {
  const { students, teachers, absences, grades, classes, subjects, evaluations, getStudentAverage } = useTenantData();
  const [classFilter, setClassFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [termFilter, setTermFilter] = useState("all");

  // Filtered evaluations
  const filteredEvals = useMemo(() => {
    let result = evaluations;
    if (classFilter !== "all") {
      const classStudentIds = students.filter(s => s.class === classFilter).map(s => s.id);
      result = result.filter(e => classStudentIds.includes(e.student_id));
    }
    if (subjectFilter !== "all") result = result.filter(e => e.subject_id === subjectFilter);
    if (termFilter !== "all") result = result.filter(e => e.term === parseInt(termFilter));
    return result;
  }, [classFilter, subjectFilter, termFilter, evaluations, students]);

  // Global stats
  const totalGrades = grades.length;
  const globalAvg = totalGrades ? Math.round((grades.reduce((s, g) => s + g.grade, 0) / totalGrades) * 100) / 100 : 0;
  const successRate = useMemo(() => {
    const passing = filteredEvals.filter(e => e.grade >= 10).length;
    return filteredEvals.length ? Math.round((passing / filteredEvals.length) * 100) : 0;
  }, [filteredEvals]);
  const absenteeismRate = useMemo(() => {
    const totalDays = students.length * 180; // approx school days
    return totalDays ? Math.round((absences.length / totalDays) * 100 * 100) / 100 : 0;
  }, [students, absences]);

  // Performance by class
  const classPerfData = useMemo(() => {
    return classes.map(cls => {
      const classStudentIds = students.filter(s => s.class === cls).map(s => s.id);
      const classEvals = filteredEvals.filter(e => classStudentIds.includes(e.student_id));
      const avg = classEvals.length ? Math.round((classEvals.reduce((s, e) => s + e.grade, 0) / classEvals.length) * 100) / 100 : 0;
      const success = classEvals.length ? Math.round((classEvals.filter(e => e.grade >= 10).length / classEvals.length) * 100) : 0;
      return { classe: cls, moyenne: avg, taux_reussite: success, effectif: classStudentIds.length };
    });
  }, [filteredEvals, classes, students]);

  // Performance by subject
  const subjectPerfData = useMemo(() => {
    return subjects.map(sub => {
      const subEvals = filteredEvals.filter(e => e.subject_id === sub.id);
      const avg = subEvals.length ? Math.round((subEvals.reduce((s, e) => s + e.grade, 0) / subEvals.length) * 100) / 100 : 0;
      const best = subEvals.length ? Math.max(...subEvals.map(e => e.grade)) : 0;
      const worst = subEvals.length ? Math.min(...subEvals.map(e => e.grade)) : 0;
      return { matiere: sub.name, moyenne: avg, meilleure: best, plus_faible: worst };
    }).filter(s => s.moyenne > 0);
  }, [filteredEvals, subjects]);

  // Average per term (evolution)
  const termEvolution = useMemo(() => {
    return [1, 2, 3].map(term => {
      let termEvals = evaluations.filter(e => e.term === term);
      if (classFilter !== "all") {
        const ids = students.filter(s => s.class === classFilter).map(s => s.id);
        termEvals = termEvals.filter(e => ids.includes(e.student_id));
      }
      if (subjectFilter !== "all") termEvals = termEvals.filter(e => e.subject_id === subjectFilter);
      const avg = termEvals.length ? Math.round((termEvals.reduce((s, e) => s + e.grade, 0) / termEvals.length) * 100) / 100 : 0;
      const success = termEvals.length ? Math.round((termEvals.filter(e => e.grade >= 10).length / termEvals.length) * 100) : 0;
      return { trimestre: `T${term}`, moyenne: avg, taux_reussite: success, evaluations: termEvals.length };
    }).filter(t => t.evaluations > 0);
  }, [classFilter, subjectFilter, evaluations, students]);

  // Grade distribution
  const gradeDistribution = useMemo(() => {
    const ranges = [
      { range: "0-4", min: 0, max: 4 }, { range: "5-7", min: 5, max: 7 },
      { range: "8-9", min: 8, max: 9 }, { range: "10-12", min: 10, max: 12 },
      { range: "13-15", min: 13, max: 15 }, { range: "16-18", min: 16, max: 18 },
      { range: "19-20", min: 19, max: 20 },
    ];
    return ranges.map(r => ({
      range: r.range,
      count: filteredEvals.filter(e => e.grade >= r.min && e.grade <= r.max).length,
    }));
  }, [filteredEvals]);

  // Absence reasons
  const absenceReasons = useMemo(() => {
    const reasonCounts = new Map<string, number>();
    let filtered = absences;
    if (classFilter !== "all") {
      const ids = students.filter(s => s.class === classFilter).map(s => s.id);
      filtered = filtered.filter(a => ids.includes(a.studentId));
    }
    filtered.forEach(a => reasonCounts.set(a.reason, (reasonCounts.get(a.reason) || 0) + 1));
    return Array.from(reasonCounts.entries()).map(([name, value]) => ({ name, value }));
  }, [classFilter, absences, students]);

  // Absence by class
  const absenceByClass = useMemo(() => {
    return classes.map(cls => {
      const ids = students.filter(s => s.class === cls).map(s => s.id);
      const count = absences.filter(a => ids.includes(a.studentId)).length;
      return { classe: cls, absences: count };
    });
  }, [classes, students, absences]);

  // Top/bottom students
  const studentRankings = useMemo(() => {
    let filteredStudents = students;
    if (classFilter !== "all") filteredStudents = students.filter(s => s.class === classFilter);
    return filteredStudents.map(s => {
      const avg = getStudentAverage(s.id, termFilter !== "all" ? parseInt(termFilter) : undefined);
      return { name: s.name, classe: s.class, moyenne: avg };
    }).sort((a, b) => b.moyenne - a.moyenne);
  }, [classFilter, termFilter, students, getStudentAverage]);

  const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--destructive))", "hsl(var(--chart-4))"];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="page-header flex items-center gap-2">
            <BarChart3 className="w-6 h-6" />
            Statistiques avancées
          </h1>
          <p className="page-subtitle">Analyse complète des performances de l'établissement</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Classe" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les classes</SelectItem>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Matière" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les matières</SelectItem>
              {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Période" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les trimestres</SelectItem>
              <SelectItem value="1">Trimestre 1</SelectItem>
              <SelectItem value="2">Trimestre 2</SelectItem>
              <SelectItem value="3">Trimestre 3</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Moyenne générale" value={`${globalAvg}/20`} icon={BarChart3} />
          <StatCard title="Taux de réussite" value={`${successRate}%`} icon={CheckCircle} trendUp={successRate >= 50} />
          <StatCard title="Taux d'absentéisme" value={`${absenteeismRate}%`} icon={AlertTriangle} trendUp={false} />
          <StatCard title="Évaluations" value={filteredEvals.length} icon={BookOpen} />
        </div>

        {/* Charts row 1: Performance by class + by subject */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Performance par classe</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={classPerfData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="classe" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="moyenne" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Moyenne" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Performance par matière</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={subjectPerfData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <YAxis dataKey="matiere" type="category" width={100} tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="moyenne" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} name="Moyenne" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charts row 2: Evolution + Success rate */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Évolution des moyennes par trimestre</h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={termEvolution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Area type="monotone" dataKey="moyenne" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.1} strokeWidth={2} name="Moyenne" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Taux de réussite par classe</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={classPerfData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="classe" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" unit="%" />
                <Tooltip />
                <Bar dataKey="taux_reussite" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} name="Taux de réussite %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charts row 3: Distribution + Absences */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Distribution des notes</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={gradeDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="range" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 10 }} />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Nombre de notes" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4">Motifs d'absences</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={absenceReasons} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {absenceReasons.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Absences by class */}
        <div className="glass-card p-6">
          <h3 className="font-semibold text-foreground mb-4">Absences par classe</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={absenceByClass}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="classe" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Bar dataKey="absences" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Absences" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top/bottom students table */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              Meilleurs élèves
            </h3>
            <div className="space-y-2">
              {studentRankings.slice(0, 5).map((s, i) => (
                <div key={s.name} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.classe}</p>
                    </div>
                  </div>
                  <span className="font-semibold text-sm text-primary">{s.moyenne}/20</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              Élèves en difficulté
            </h3>
            <div className="space-y-2">
              {studentRankings.filter(s => s.moyenne > 0).slice(-5).reverse().map((s, i) => (
                <div key={s.name} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center text-xs font-bold text-destructive">{studentRankings.length - i}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.classe}</p>
                    </div>
                  </div>
                  <span className="font-semibold text-sm text-destructive">{s.moyenne}/20</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
