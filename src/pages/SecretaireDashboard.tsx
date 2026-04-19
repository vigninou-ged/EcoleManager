import { useState, useCallback, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, GraduationCap, BookOpen, FileText, FolderOpen, Megaphone } from "lucide-react";
import { useTenantData } from "@/hooks/useTenantData";
import TeacherClassAssignment from "@/components/censeur/TeacherClassAssignment";
import AssignmentHistoryLog from "@/components/censeur/AssignmentHistoryLog";

export default function SecretaireDashboard() {
  const { students, teachers, classes } = useTenantData();

  const [localTeachers, setLocalTeachers] = useState(teachers);
  useEffect(() => {
    if (teachers.length > 0) setLocalTeachers(teachers);
  }, [teachers]);

  const handleAssign = useCallback((teacherId: string, newClasses: string[]) => {
    setLocalTeachers(prev =>
      prev.map(t => (t.id === teacherId ? { ...t, classes: newClasses } : t))
    );
  }, []);
  return (
    <DashboardLayout role="secretaire">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FolderOpen className="w-6 h-6" />
            Tableau de bord — Secrétariat
          </h1>
          <p className="text-muted-foreground text-sm">Gestion administrative des dossiers et inscriptions</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="w-5 h-5 mx-auto mb-2 text-primary" />
              <p className="text-lg font-bold text-foreground">{students.length}</p>
              <p className="text-xs text-muted-foreground">Élèves inscrits</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <BookOpen className="w-5 h-5 mx-auto mb-2 text-chart-2" />
              <p className="text-lg font-bold text-foreground">{localTeachers.length}</p>
              <p className="text-xs text-muted-foreground">Enseignants</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <GraduationCap className="w-5 h-5 mx-auto mb-2 text-chart-3" />
              <p className="text-lg font-bold text-foreground">{classes.length}</p>
              <p className="text-xs text-muted-foreground">Classes</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <FileText className="w-5 h-5 mx-auto mb-2 text-chart-4" />
              <p className="text-lg font-bold text-foreground">—</p>
              <p className="text-xs text-muted-foreground">Documents en attente</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick actions */}
        <Card>
          <CardHeader><CardTitle className="text-base">Accès rapide</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: "Gérer les élèves", href: "/students", icon: Users },
              { label: "Gérer les enseignants", href: "/teachers", icon: BookOpen },
              { label: "Niveaux & Classes", href: "/levels-classes", icon: GraduationCap },
              { label: "Import / Export", href: "/import-export", icon: FileText },
              { label: "Annonces", href: "/announcements", icon: Megaphone },
              { label: "Messagerie", href: "/messaging", icon: FolderOpen },
            ].map(item => (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-3 p-4 rounded-lg bg-accent/50 hover:bg-accent transition-colors"
              >
                <item.icon className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium text-foreground">{item.label}</span>
              </a>
            ))}
          </CardContent>
        </Card>

        {/* Derniers élèves */}
        <Card>
          <CardHeader><CardTitle className="text-base">Derniers élèves inscrits</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {students.slice(0, 5).map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                <div>
                  <p className="text-sm font-medium text-foreground">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.class} — {s.email}</p>
                </div>
                <span className="text-xs text-muted-foreground">Parent: {s.parentName}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        {/* Teacher class assignment */}
        <TeacherClassAssignment
          teachers={localTeachers}
          allClasses={classes}
          onAssign={handleAssign}
          changedByRole="Secrétaire"
        />
        <AssignmentHistoryLog />
      </div>
    </DashboardLayout>
  );
}
