import { useState, useCallback, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, BookOpen, Calendar, ClipboardList, BarChart3, Eye } from "lucide-react";
import { useTenantData } from "@/hooks/useTenantData";
import TeacherClassAssignment from "@/components/censeur/TeacherClassAssignment";
import AssignmentHistoryLog from "@/components/censeur/AssignmentHistoryLog";

export default function CenseurDashboard() {
  const { students, evaluations, absences, subjects, teachers, classes } = useTenantData();

  const [localTeachers, setLocalTeachers] = useState(teachers);
  useEffect(() => {
    if (teachers.length > 0) setLocalTeachers(teachers);
  }, [teachers]);

  const handleAssign = useCallback((teacherId: string, newClasses: string[]) => {
    setLocalTeachers(prev =>
      prev.map(t => (t.id === teacherId ? { ...t, classes: newClasses } : t))
    );
  }, []);

  const totalEvals = evaluations.length;
  const totalAbsences = absences.length;
  const avgGrade = evaluations.length > 0
    ? (evaluations.reduce((s, e) => s + e.grade, 0) / evaluations.length).toFixed(1)
    : "0";

  const recentAbsences = absences
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const recentEvals = evaluations
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <DashboardLayout role="censeur">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Eye className="w-6 h-6" />
            Tableau de bord — Censeur
          </h1>
          <p className="text-muted-foreground text-sm">Suivi pédagogique et éducatif (lecture seule)</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="w-5 h-5 mx-auto mb-2 text-primary" />
              <p className="text-lg font-bold text-foreground">{students.length}</p>
              <p className="text-xs text-muted-foreground">Élèves</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <ClipboardList className="w-5 h-5 mx-auto mb-2 text-chart-2" />
              <p className="text-lg font-bold text-foreground">{totalEvals}</p>
              <p className="text-xs text-muted-foreground">Évaluations</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Calendar className="w-5 h-5 mx-auto mb-2 text-destructive" />
              <p className="text-lg font-bold text-foreground">{totalAbsences}</p>
              <p className="text-xs text-muted-foreground">Absences</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <BarChart3 className="w-5 h-5 mx-auto mb-2 text-chart-4" />
              <p className="text-lg font-bold text-foreground">{avgGrade}/20</p>
              <p className="text-xs text-muted-foreground">Moy. générale</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Dernières absences */}
          <Card>
            <CardHeader><CardTitle className="text-base">Dernières absences</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {recentAbsences.map(a => {
                const student = students.find(s => s.id === a.studentId);
                return (
                  <div key={a.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                    <div>
                      <p className="text-sm font-medium text-foreground">{student?.name || a.studentId}</p>
                      <p className="text-xs text-muted-foreground">{a.reason}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(a.date).toLocaleDateString("fr-FR")}</span>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Dernières évaluations */}
          <Card>
            <CardHeader><CardTitle className="text-base">Dernières évaluations</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {recentEvals.map(e => {
                const student = students.find(s => s.id === e.student_id);
                const subject = subjects.find(s => s.id === e.subject_id);
                return (
                  <div key={e.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                    <div>
                      <p className="text-sm font-medium text-foreground">{student?.name || e.student_id}</p>
                      <p className="text-xs text-muted-foreground">{subject?.name} — {e.type}</p>
                    </div>
                    <Badge variant={e.grade >= 10 ? "default" : "destructive"}>{e.grade}/20</Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Teacher class assignment */}
        <TeacherClassAssignment
          teachers={localTeachers}
          allClasses={classes}
          onAssign={handleAssign}
          changedByRole="Censeur"
        />
        <AssignmentHistoryLog />
      </div>
    </DashboardLayout>
  );
}
